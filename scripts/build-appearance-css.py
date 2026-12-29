#!/usr/bin/env python3
"""Build the screen-only dark counterpart of Potts Modern's legacy CSS.

Keep the original light CSS unchanged. Mirror its colour declarations in their
original order/specificity, including transparent/inherit resets, so responsive
rules and existing component-specific exceptions continue to work. This generator
is deliberately limited to the stylesheet's current CSS grammar (rules and media
queries); fail explicitly if the grammar changes.
"""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'resources/css/theme.css'
TARGET = ROOT / 'resources/css/appearance-dark.generated.css'

COLOUR = re.compile(
    r'''url\((?:[^()"'\\]|\\.|"[^"]*"|'[^']*')*\)|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|'''
    r'''rgba?\(\s*[\d.]+(?:\s*,\s*|\s+)[\d.]+(?:\s*,\s*|\s+)[\d.]+(?:\s*[,/]\s*[\d.]+)?\s*\)|'''
    r'''#[\da-fA-F]{3,8}\b|(?<![\w-])(?:white|black)(?![\w-])''', re.I
)
SCOPE = ':where(html[data-bs-theme="dark"])'
SURFACE = (32, 41, 44)
TEXT_BASE = (239, 243, 240)

def blend(a, b, fraction):
    return tuple(round(x * (1-fraction) + y*fraction) for x,y in zip(a,b))

def luminance(rgb):
    def linear(v):
        v /= 255
        return v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4
    return sum(w*linear(v) for w,v in zip((.2126,.7152,.0722),rgb))

def parse_colour(token):
    if token.lower() in ('white','black'):
        return ((255,255,255) if token.lower()=='white' else (0,0,0)),1
    if token.startswith('#'):
        value=token[1:]
        if len(value) in (3,4): value=''.join(c*2 for c in value)
        if len(value) not in (6,8): return None
        rgb=tuple(int(value[i:i+2],16) for i in (0,2,4))
        return rgb,int(value[6:8],16)/255 if len(value)==8 else 1
    if token.lower().startswith('rgb'):
        values=[float(v) for v in re.findall(r'[\d.]+', token)]
        return tuple(round(v) for v in values[:3]), values[3] if len(values)==4 else 1
    return None

def as_css(rgb,alpha):
    return '#'+''.join(f'{v:02x}' for v in rgb) if alpha>=.999 else 'rgba(%d,%d,%d,%s)' % (*rgb, f'{alpha:.3f}'.rstrip('0').rstrip('.'))

def dark_colour(token, role):
    parsed=parse_colour(token)
    if not parsed: return token
    rgb,alpha=parsed
    light=luminance(rgb)
    if role=='text':
        # Lift dark coloured labels and links to a readable foreground, retaining
        # hue. Do not dim existing light text (e.g. white on a dark header).
        while luminance(rgb)<.55:
            rgb=blend(rgb,TEXT_BASE,.15)
        if alpha<.7: alpha=max(alpha,.78)
    elif role=='surface':
        if alpha < .35:
            # Existing translucent highlights over the dark masthead remain
            # light. Subtle light-mode dark tints turn into light tints.
            if light < .28 and rgb != (0,0,0):
                rgb=blend(rgb,TEXT_BASE,.65)
        elif light > .18:
            # Pale cards, badges and gender/chart surfaces keep a muted tint.
            chroma=max(rgb)-min(rgb)
            rgb=blend(SURFACE,rgb,.12 if chroma<25 else .21)
        # Dark gradients and saturated action surfaces should remain dark.
    elif role=='edge':
        if light > .7:
            rgb=blend(SURFACE,rgb,.24)
        elif light < .18 and alpha<.7:
            rgb=blend(rgb,TEXT_BASE,.59)
        elif light < .15:
            rgb=blend(rgb,TEXT_BASE,.35)
    return as_css(rgb,alpha)

def convert(prop,value):
    if prop in ('color','fill','stroke','caret-color','text-decoration-color','--bs-popover-body-color') or prop.endswith('-text-color'):
        role='text'
    elif prop in ('background','background-color','background-image') or prop in ('--bs-popover-bg','--bs-popover-header-bg','--bs-table-bg','--bs-table-striped-bg','--bs-table-hover-bg'):
        role='surface'
    elif prop.startswith('border') or prop.startswith('outline') or prop in ('--bs-popover-border-color','accent-color'):
        role='edge'
    else:
        return None
    if role=='surface':
        # Direct accent fills are different from light-on-dark link colours.
        value=re.sub(r'var\(--potts-blue-dark(?:\s*,[^()]*)?\)', 'var(--potts-dark-action-hover)', value)
        value=re.sub(r'var\(--potts-blue(?:\s*,[^()]*)?\)', 'var(--potts-dark-action)', value)
    if role=='text':
        value=value.replace('var(--potts-primary,','var(--potts-blue,').replace('var(--potts-accent,','var(--potts-gold,')
    return COLOUR.sub(lambda m:dark_colour(m.group(),role),value)

# Split lists only at top level, not inside :is(), :has(), attribute selectors,
# quoted content, gradients or URLs.
def split_top(s, delim):
    out=[]; start=0; stack=[]; quote=None; esc=False
    for i,c in enumerate(s):
        if esc: esc=False; continue
        if c=='\\': esc=True; continue
        if quote:
            if c==quote: quote=None
            continue
        if c in ('"',"'"): quote=c; continue
        if c in '([': stack.append(c)
        elif c in ')]':
            if not stack or stack.pop() != {')':'(',']':'['}[c]: raise ValueError('unbalanced CSS')
        elif c==delim and not stack:
            out.append(s[start:i]);start=i+1
    if quote or stack: raise ValueError('unbalanced CSS value')
    out.append(s[start:])
    return out

def scope(selector):
    selector=selector.strip()
    if re.match(r'(?i)^html(?=$|[.\s:#>+~\[])',selector):
        return re.sub(r'(?i)^html', 'html:where([data-bs-theme="dark"])',selector,count=1)
    if selector.startswith(':root'):
        return selector.replace(':root',':root:where([data-bs-theme="dark"])',1)
    # Direction can be declared on html itself or on a nested container.
    # Do not require a descendant [dir] when webtrees sets <html dir="ltr">.
    if selector.startswith('[dir]'):
        return SCOPE+selector+',\n'+SCOPE+' '+selector
    return SCOPE+' '+selector

def rules(css):
    # Comments are removed before scanning. Exact original selectors are
    # preserved; balanced parentheses/brackets and strings protect data URLs.
    start=0; header=None; depth=0; quote=None; esc=False; parens=0; brackets=0
    for i,c in enumerate(css):
        if esc: esc=False; continue
        if c=='\\': esc=True; continue
        if quote:
            if c==quote: quote=None
            continue
        if c in ('"',"'"): quote=c; continue
        if c=='(': parens+=1
        elif c==')': parens-=1
        elif c=='[': brackets+=1
        elif c==']': brackets-=1
        elif not parens and not brackets:
            if c=='{':
                if depth==0: header=css[start:i].strip(); body_start=i+1
                depth+=1
            elif c=='}':
                depth-=1
                if depth==0:
                    yield header,css[body_start:i]
                    start=i+1
    if depth or quote or parens or brackets or css[start:].strip():
        raise ValueError('unexpected or unbalanced CSS rule')

def render(css):
    result=[]
    for selector,body in rules(css):
        # A legacy malformed reduced-motion selector contains no colour rule.
        # Leave it untouched in the original stylesheet.
        if selector == 'body.potts-reduced-motion .potts-back-to-top,\n@media (prefers-reduced-motion: reduce)':
            continue
        if selector.startswith('@'):
            if not selector.startswith('@media'): raise ValueError('Unrecognised at-rule '+selector)
            if re.search(r'\bprint\b',selector): continue
            nested=render(body)
            if nested: result.append(selector+' {\n'+nested+'\n}')
            continue
        declarations=[]
        for raw in split_top(body,';'):
            if not raw.strip(): continue
            if ':' not in raw: raise ValueError('unexpected declaration: '+selector+' '+repr(body[-1000:]))
            prop,value=raw.strip().split(':',1);prop=prop.strip()
            # Do not replace shared root design tokens: appearance.css supplies
            # purpose-built dark tokens after the generated companion.
            if prop.startswith('--potts-'): continue
            value=convert(prop,value.strip())
            if value is not None: declarations.append(prop+': '+value+';')
        if declarations:
            scoped=',\n'.join(scope(s) for s in split_top(selector,','))
            result.append(scoped+' {\n  '+'\n  '.join(declarations)+'\n}')
    return '\n\n'.join(result)

css=re.sub(r'/\*.*?\*/','',SOURCE.read_text(),flags=re.S)
generated='/* Generated by scripts/build-appearance-css.py; do not edit. */\n@media screen {\n'+render(css)+'\n}\n'
if '--check' in sys.argv:
    if TARGET.read_text()!=generated: raise SystemExit('Regenerate dark appearance CSS before committing.')
else:
    TARGET.write_text(generated)
print('PASS generated dark appearance stylesheet',len(generated),'characters')
