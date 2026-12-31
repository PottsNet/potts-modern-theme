(function () {
  'use strict';

  if (window.__pottsModernThemeInitialised) {
    return;
  }

  window.__pottsModernThemeInitialised = true;

  const icons = window.PottsModernThemeIcons || {};
  const settings = window.PottsModernThemeSettings || {};
  const labels = {
    'family tree': 'family-tree',
    'charts': 'charts',
    'lists': 'lists',
    'calendar': 'calendar',
    'reports': 'reports',
    'clippings cart': 'cart',
    'search': 'search',
    'stories': 'stories',
    'more charts': 'more-charts',
    'books': 'books',
    'your book': 'your-book',
    'faq': 'faq',
    'faqs': 'faq',
    'frequently asked questions': 'faq',
    'question and answer': 'faq',
    'questions and answers': 'faq',
    'häufig gestellte fragen': 'faq',
    'fragen und antworten': 'faq',
    'foire aux questions': 'faq',
    'questions fréquentes': 'faq',
    'preguntas frecuentes': 'faq',
    'veelgestelde vragen': 'faq',
    'najczęściej zadawane pytania': 'faq',
    'perguntas frequentes': 'faq',
    'domande frequenti': 'faq',
    'často kladené dotazy': 'faq',
    'gyakran ismételt kérdések': 'faq',
    'vanliga frågor': 'faq',
    'ofte stillede spørgsmål': 'faq',
    'usein kysytyt kysymykset': 'faq',
    'întrebări frecvente': 'faq',
    'soalan lazim': 'faq',
    'sıkça sorulan sorular': 'faq'
  };

  function normalise(value) {
    return String(value || '').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function labelFor(anchor) {
    const text = normalise(anchor.innerText || anchor.textContent);

    for (const label of Object.keys(labels)) {
      if (text === label || text.startsWith(label + ' ')) {
        return label;
      }
    }

    const image = anchor.querySelector('img');
    const alt = image ? normalise(image.getAttribute('alt') || image.getAttribute('title')) : '';
    return Object.prototype.hasOwnProperty.call(labels, alt) ? alt : '';
  }

  const relationshipLabels = [
    'adoptive father', 'adoptive mother',
    'adopted son', 'adopted daughter',
    'younger brother', 'younger sister',
    'elder brother', 'elder sister',
    'half-brother', 'half-sister',
    'step-brother', 'step-sister',
    'stepfather', 'stepmother',
    'father', 'mother', 'parent', 'parents',
    'husband', 'wife', 'spouse', 'partner',
    'son', 'daughter', 'child',
    'brother', 'sister', 'sibling',
    'himself', 'herself', 'self'
  ];

  function cleanRelationshipLabel(value) {
    return normalise(value)
      .replace(/[▾▼⌄⌃✓✔]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function relationshipLabelFor(cell) {
    const values = [
      cleanRelationshipLabel(cell.innerText || ''),
      cleanRelationshipLabel(cell.textContent || ''),
      cleanRelationshipLabel((cell.innerText || '').split(/\r?\n/)[0] || '')
    ];

    for (const value of values) {
      for (const label of relationshipLabels) {
        if (value === label || value.startsWith(label + ' ')) {
          return label;
        }
      }
    }

    return '';
  }

  function isIndividualPage() {
    const path = window.location.pathname.toLowerCase();
    const query = new URLSearchParams(window.location.search);

    // Prefer the route itself. This works before AJAX-loaded sidebar content
    // such as the Family navigator has finished rendering.
    if (/\/individual(?:\/|$)/.test(path) || /individual\.php$/.test(path)) {
      return true;
    }

    // Older/non-pretty webtrees URLs use individual.php?pid=...
    if (query.has('pid') && path.includes('individual')) {
      return true;
    }

    const main = document.querySelector('main');

    if (!main) {
      return false;
    }

    return Boolean(main.querySelector('#individual-tabs, .wt-tabs-individual')) &&
      Boolean(main.querySelector('#individual-names'));
  }

  function getFactsRoot() {
    const selectors = [
      'main .wt-tab-facts',
      'main #facts_content',
      'main [id*="facts_content"]',
      'main [id*="personal_facts"]',
      'main [data-tab="facts"]',
      'main .wt-facts-table'
    ];

    for (const selector of selectors) {
      const match = document.querySelector(selector);

      if (!match) {
        continue;
      }

      if (match.matches('.wt-facts-table')) {
        return match.closest('[id*="facts"], .tab-pane, .card, section, div') || match.parentElement || match;
      }

      return match;
    }

    return null;
  }

  function isInsideFactsRoot(element) {
    const root = getFactsRoot();
    return Boolean(root && element && (root === element || root.contains(element)));
  }

  function primaryFactsTable(root) {
    if (!root) {
      return null;
    }

    const tables = [];

    if (root.matches && root.matches('table')) {
      tables.push(root);
    }

    root.querySelectorAll('table').forEach(function (table) {
      const containingTable = table.parentElement ? table.parentElement.closest('table') : null;

      if (!containingTable) {
        tables.push(table);
      }
    });

    return tables.reduce(function (largest, table) {
      const rowCount = directFactRows(table).length;
      const largestCount = largest ? directFactRows(largest).length : -1;
      return rowCount > largestCount ? table : largest;
    }, null);
  }

  function directFactRows(table) {
    if (!table || !table.tBodies) {
      return [];
    }

    return Array.from(table.tBodies).flatMap(function (body) {
      return Array.from(body.children).filter(function (row) {
        return row.matches && row.matches('tr');
      });
    });
  }

  function responsiveFactCategory(row, firstCell) {
    if (rowLooksLikeHistoricalFact(row)) {
      return 'historic';
    }

    const attributes = [row.className || '', row.id || ''];
    Array.from(row.attributes || []).forEach(function (attribute) {
      if (attribute.name.startsWith('data-')) {
        attributes.push(attribute.value || '');
      }
    });

    const signature = normalise(attributes.join(' ').replace(/[_-]+/g, ' '));

    if (/\b(?:associate|associated|witness)\b/.test(signature)) {
      return 'associated';
    }

    if (/\b(?:relation|relative|close relative)\b/.test(signature)) {
      return 'relative';
    }

    const summary = normalise(firstCell ? firstCell.textContent || '' : '');
    if (/\b(?:birth|death|marriage|christening|baptism|burial|cremation|adoption|divorce|occupation|residence) of (?:a |an |the |his |her )?(?:father|mother|parent|son|daughter|child|brother|sister|spouse|husband|wife|grandfather|grandmother|grandson|granddaughter)\b/.test(summary)) {
      return 'relative';
    }

    return 'personal';
  }

  function markResponsiveFactTiles(root) {
    if (!root) {
      return;
    }

    root.classList.add('potts-facts-root');

    const table = primaryFactsTable(root);
    if (!table) {
      return;
    }

    table.classList.add('potts-responsive-facts-table');

    directFactRows(table).forEach(function (row) {
      const cells = Array.from(row.children).filter(function (cell) {
        return cell.matches && cell.matches('th, td');
      });

      if (cells.length < 2 || row.querySelector('input[type="checkbox"]')) {
        return;
      }

      row.classList.add('potts-responsive-fact-tile');
      cells[0].classList.add('potts-responsive-fact-start');
      cells[cells.length - 1].classList.add('potts-responsive-fact-end');

      const category = responsiveFactCategory(row, cells[0]);
      const palette = {
        personal: { background: '#f5ecda', accent: '#b98638' },
        associated: { background: '#e7eff2', accent: '#648b95' },
        relative: { background: '#e7efe6', accent: '#789078' },
        historic: { background: '#ecebe7', accent: '#7c8284' }
      }[category];

      row.classList.remove(
        'potts-fact-category-personal',
        'potts-fact-category-associated',
        'potts-fact-category-relative',
        'potts-fact-category-historic'
      );
      row.classList.add('potts-fact-category-' + category);
      row.style.setProperty('border-left-color', 'var(--potts-fact-' + category + '-edge, ' + palette.accent + ')', 'important');
      cells[0].style.setProperty('background-color', 'var(--potts-fact-' + category + '-surface, ' + palette.background + ')', 'important');
      cells[0].style.setProperty('border-left-color', 'var(--potts-fact-' + category + '-edge, ' + palette.accent + ')', 'important');
    });
  }

  function nearbyText(element, levels) {
    let node = element;
    let text = '';

    for (let i = 0; node && i < levels; i += 1) {
      text += ' ' + (node.textContent || '');
      node = node.parentElement;
    }

    return normalise(text);
  }

  function findVisualCell(element) {
    let node = element;

    for (let i = 0; node && i < 6; i += 1) {
      if (node.matches && node.matches('td, th')) {
        return node;
      }

      const parent = node.parentElement;

      if (!parent) {
        return null;
      }

      const siblings = Array.from(parent.children || []);
      const rowText = normalise(parent.textContent || '');
      const hasPersonReference = Boolean(
        parent.querySelector('a[href*="individual"], a[href*="individual.php"]') ||
        /\b\d{4}[–-]\d{0,4}\b/.test(rowText)
      );

      if (siblings.length >= 2 && siblings.length <= 5 && hasPersonReference) {
        return node;
      }

      node = parent;
    }

    return null;
  }

  function clearLegacyCellColours(cell, preserveTitleClass) {
    cell.style.setProperty('background-image', 'none', 'important');

    cell.querySelectorAll('*').forEach(function (child) {
      if (preserveTitleClass && child.classList.contains(preserveTitleClass)) {
        return;
      }

      child.style.setProperty('background-color', 'transparent', 'important');
      child.style.setProperty('background-image', 'none', 'important');
    });
  }

  function enhanceFamilyNavigator() {
    if (!isIndividualPage()) {
      return;
    }

    const main = document.querySelector('main');
    const navigator = main ? findFamilyNavigator(main) : null;

    if (!navigator) {
      return;
    }

    navigator.querySelectorAll('td, th, div, span, button, a').forEach(function (element) {
      const label = relationshipLabelFor(element);

      if (!label) {
        return;
      }

      const cleaned = cleanRelationshipLabel(element.innerText || element.textContent || '');

      // Only use the compact relationship label itself, not an entire row
      // beginning with words such as "father" or "mother".
      if (cleaned.length > label.length + 4) {
        return;
      }

      const cell = findVisualCell(element);

      if (!cell) {
        return;
      }

      const context = nearbyText(cell, 7);
      const parent = cell.parentElement;
      const hasPersonReference = Boolean(
        parent && (
          parent.querySelector('a[href*="individual"], a[href*="individual.php"]') ||
          /\b\d{4}[–-]\d{0,4}\b/.test(parent.textContent || '')
        )
      );

      if (!context.includes('family navigator') && !context.includes('family with') && !hasPersonReference) {
        return;
      }

      cell.classList.add('potts-family-role-cell');

      const row = cell.closest('tr');

      if (row) {
        row.classList.add('potts-family-person-row');
        Array.from(row.children).forEach(function (sibling) {
          if (sibling !== cell && sibling.matches('th, td')) {
            sibling.classList.add('potts-family-person-cell');
          }
        });
      }

      const isSelf = label === 'himself' || label === 'herself' || label === 'self';

      if (isSelf) {
        cell.classList.add('potts-family-self-cell');
      }

      cell.style.setProperty('background-color', isSelf ? 'var(--potts-family-self-surface, #efe3cb)' : 'var(--potts-family-role-surface, #e3eadf)', 'important');
      clearLegacyCellColours(cell, '');
    });
  }

  const factLabels = [
    'e-mail address', 'email address', 'military service', 'naturalisation',
    'physical description', 'social security number', 'national id number',
    'adoption', 'annulment', 'baptism', 'bar mitzvah', 'bat mitzvah',
    'birth', 'blessing', 'burial', 'caste', 'census', 'christening',
    'confirmation', 'cremation', 'death', 'divorce', 'education',
    'emigration', 'engagement', 'fax', 'immigration', 'marriage',
    'occupation', 'ordination', 'phone', 'probate', 'property', 'religion',
    'residence', 'retirement', 'telephone', 'title', 'website', 'will',
    'religious marriage', 'family photo', 'photo', 'sporting', 'sports', 'sport',
    'letter', 'address'
  ];

  const factIconKeys = {
    'adoption': 'fact-adoption',
    'annulment': 'fact-divorce',
    'baptism': 'fact-baptism',
    'bar mitzvah': 'fact-faith',
    'bat mitzvah': 'fact-faith',
    'birth': 'fact-birth',
    'blessing': 'fact-faith',
    'burial': 'fact-burial',
    'caste': 'fact-generic',
    'census': 'fact-census',
    'christening': 'fact-baptism',
    'confirmation': 'fact-faith',
    'cremation': 'fact-burial',
    'death': 'fact-death',
    'divorce': 'fact-divorce',
    'education': 'fact-education',
    'emigration': 'fact-immigration',
    'engagement': 'fact-marriage',
    'immigration': 'fact-immigration',
    'marriage': 'fact-marriage',
    'religious marriage': 'fact-marriage',
    'military service': 'fact-military',
    'naturalisation': 'fact-citizenship',
    'occupation': 'fact-occupation',
    'ordination': 'fact-faith',
    'probate': 'fact-will',
    'property': 'fact-property',
    'religion': 'fact-faith',
    'residence': 'fact-residence',
    'retirement': 'fact-retirement',
    'will': 'fact-will',
    'address': 'fact-address',
    'e-mail address': 'fact-email',
    'email address': 'fact-email',
    'phone': 'fact-phone',
    'telephone': 'fact-phone',
    'fax': 'fact-phone',
    'website': 'fact-generic',
    'title': 'fact-generic',
    'physical description': 'fact-generic',
    'social security number': 'fact-generic',
    'national id number': 'fact-citizenship',
    'family photo': 'fact-photo',
    'photo': 'fact-photo',
    'sporting': 'fact-sport',
    'sports': 'fact-sport',
    'sport': 'fact-sport',
    'letter': 'fact-letter'
  };

  function originalFactLabel(cell, label, sourceElement) {
    // Keep the actual webtrees/localised heading separate from the lower-case
    // key used to match icons and duplicate markup. Persist it for re-renders.
    const stored = cell.getAttribute('data-potts-fact-title');
    if (stored) {
      return stored;
    }

    const readable = function (value) {
      return String(value || '').replace(/[▾▼⌄⌃✓✔]+/g, '').replace(/\s+/g, ' ').trim();
    };
    const explicit = cell.querySelector('.wt-fact-label, .descriptionbox');
    const candidates = [explicit, sourceElement].filter(Boolean);
    for (const candidate of candidates) {
      const original = readable(candidate.textContent);
      const key = cleanRelationshipLabel(original);
      if (key === label || (candidate === explicit && key.startsWith(label + ' '))) {
        return original;
      }
    }

    const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement?.closest('a, button, input, select, textarea, .potts-fact-actions, .wt-fact-age, [class*="fact-age"]')) {
        continue;
      }
      const original = readable(node.nodeValue);
      if (cleanRelationshipLabel(original) === label) {
        return original;
      }
    }

    for (const line of String(cell.innerText || cell.textContent || '').split(/\r?\n/)) {
      const original = readable(line);
      if (cleanRelationshipLabel(original) === label) {
        return original;
      }
    }
    return label;
  }

  function ensureFactTitleElement(cell, label) {
    const existing = cell.querySelector(':scope > .potts-event-title-panel, .potts-fact-title');

    if (existing) {
      return existing;
    }

    // webtrees may render an event name as a bare text node rather than an
    // element.  Create a real title panel so its background and border can be
    // styled reliably and independently from the rest of the summary cell.
    const candidates = Array.from(cell.querySelectorAll('div, span, strong, b'));
    const exactElement = candidates.find(function (candidate) {
      if (candidate.children.length !== 0 || candidate.closest('a, button, .potts-fact-actions')) {
        return false;
      }

      const value = cleanRelationshipLabel(candidate.textContent || '');
      return value === label;
    });

    if (exactElement) {
      exactElement.classList.add('potts-fact-title');
      return exactElement;
    }

    const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        const parent = node.parentElement;
        const value = cleanRelationshipLabel(node.nodeValue || '');

        if (!parent || value !== label) {
          return NodeFilter.FILTER_REJECT;
        }

        if (parent.closest('a, button, input, select, textarea, .potts-fact-actions, .wt-fact-age, [class*="fact-age"]')) {
          return NodeFilter.FILTER_REJECT;
        }

        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const textNode = walker.nextNode();

    if (textNode && textNode.parentNode) {
      const title = document.createElement('span');
      title.className = 'potts-fact-title';
      title.textContent = originalFactLabel(cell, label);
      textNode.parentNode.replaceChild(title, textNode);
      return title;
    }

    // Last-resort fallback.  This guarantees every top-level fact has a
    // dedicated visual heading even when a third-party module supplies
    // unconventional markup.
    const title = document.createElement('span');
    title.className = 'potts-fact-title';
    title.textContent = originalFactLabel(cell, label);
    cell.insertBefore(title, cell.firstChild);
    return title;
  }

  function formatHistoricalAgeMarkers(root) {
    const marker = '__POTTS_HISTORY_AGE__';
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node = walker.nextNode();

    while (node) {
      if ((node.nodeValue || '').includes(marker)) {
        nodes.push(node);
      }
      node = walker.nextNode();
    }

    nodes.forEach(function (textNode) {
      const text = textNode.nodeValue || '';
      const position = text.indexOf(marker);
      const title = text.substring(0, position).trim();
      const age = text.substring(position + marker.length).trim();

      if (!title || !age || !textNode.parentNode) {
        return;
      }

      const titleElement = document.createElement('span');
      titleElement.className = 'potts-history-event-type';
      titleElement.textContent = title;

      const ageElement = document.createElement('div');
      ageElement.className = 'potts-history-event-age small text-muted mt-2';
      ageElement.textContent = age;

      const fragment = document.createDocumentFragment();
      fragment.appendChild(titleElement);
      fragment.appendChild(ageElement);
      textNode.parentNode.replaceChild(fragment, textNode);
    });
  }

  function compactFactHeading(cell) {
    const selectors = [
      '.wt-fact-label', '.descriptionbox', '.potts-fact-title',
      'strong', 'b', 'th > div:first-child', 'td > div:first-child'
    ];

    for (const selector of selectors) {
      const candidate = cell.querySelector(selector);

      if (!candidate) {
        continue;
      }

      const values = String(candidate.innerText || candidate.textContent || '')
        .split(/\r?\n/)
        .map(cleanRelationshipLabel)
        .filter(Boolean);

      for (const rawValue of values) {
        const value = rawValue.replace(/\s+age\s*:\s*.*$/i, '').trim();

        if (value && value !== 'fact or event' && value.length <= 60 && !value.startsWith('age:')) {
          return value;
        }
      }
    }

    const firstLine = String(cell.innerText || cell.textContent || '')
      .split(/\r?\n/)
      .map(cleanRelationshipLabel)
      .find(function (value) {
        return value && value !== 'fact or event' && !value.startsWith('age:') && value.length <= 60;
      });

    return firstLine || '';
  }

  function factLabelFor(element) {
    const raw = String(element.getAttribute('data-potts-fact-title') || element.innerText || element.textContent || '');
    const lines = raw.split(/\r?\n/).map(cleanRelationshipLabel).filter(Boolean);
    const values = [cleanRelationshipLabel(raw)].concat(lines.slice(0, 2));

    for (const value of values) {
      for (const label of factLabels) {
        if (value === label || value.startsWith(label + ' ')) {
          return label;
        }
      }
    }

    return '';
  }

  function hideLegacyFactSymbols(cell) {
    cell.querySelectorAll('img, svg, i, [class*="icon"], [class*="fa-"], [style*="background-image"]').forEach(function (candidate) {
      if (candidate.classList.contains('potts-modern-fact-icon')) {
        return;
      }

      if (candidate.closest('a, button, input, select, textarea, .potts-fact-title, .potts-original-fact-title, .potts-legacy-fact-symbol') || isFactActionControl(candidate)) {
        return;
      }

      let graphic = candidate.matches('img, svg, i, .wt-fact-icon');
      if (!graphic) {
        const text = normalise(candidate.textContent || '');
        if (text.length > 4) {
          return;
        }
        const rect = candidate.getBoundingClientRect();
        graphic = rect.width <= 84 && rect.height <= 84;
      }

      if (graphic) {
        candidate.classList.add('potts-legacy-fact-symbol');
        candidate.setAttribute('aria-hidden', 'true');
      }
    });

    const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    let node = walker.nextNode();

    while (node) {
      textNodes.push(node);
      node = walker.nextNode();
    }

    textNodes.forEach(function (textNode) {
      const parent = textNode.parentElement;
      const value = String(textNode.nodeValue || '').trim();

      if (!parent || parent.closest('a, button, .potts-fact-title, .potts-modern-fact-icon')) {
        return;
      }

      if (value.length <= 4 && /[\u2600-\u27BF\u{1F300}-\u{1FAFF}]/u.test(value)) {
        textNode.nodeValue = '';
      }
    });
  }

  function normaliseEventTitlePanel(panel) {
    if (!panel || !panel.classList || !panel.classList.contains('potts-event-title-panel')) {
      return;
    }

    // The title panel must contain exactly one modern icon and one text span.
    // Earlier enhancement passes could leave a second icon behind, which is
    // why two symbols appeared beside Birth, Residence and Baptism.
    const iconsInPanel = Array.from(panel.querySelectorAll('.potts-modern-fact-icon'));
    const primaryIcon = iconsInPanel.shift() || null;
    iconsInPanel.forEach(function (duplicate) {
      duplicate.remove();
    });

    // Remove every other icon source from inside the title panel.  Some
    // webtrees fact labels retain an original SVG/icon wrapper as well as the
    // Potts Modern icon, which produced two matching symbols for Birth,
    // Residence, Occupation, Letter and similar events.
    panel.querySelectorAll('img, svg, i, [role="img"], [class*="wt-icon"], [class*="fa-"], [class*="icon-"]').forEach(function (candidate) {
      if (candidate === primaryIcon || candidate.closest('.potts-modern-fact-icon') === primaryIcon) {
        return;
      }
      candidate.remove();
    });

    const label = panel.querySelector(':scope > .potts-event-title-text');
    Array.from(panel.children).forEach(function (child) {
      if (child === label || child.classList.contains('potts-modern-fact-icon')) {
        return;
      }

      // Remove copied legacy icon wrappers and any stale title fragments.
      child.remove();
    });
  }

  function addModernFactIcon(cell, titleElement, label) {
    const iconKey = factIconKeys[label] || 'fact-generic';
    cell.setAttribute('data-potts-fact-type', label.replace(/[^a-z0-9]+/g, '-'));

    hideLegacyFactSymbols(cell);

    if (settings.SHOW_EVENT_ICONS === '0') {
      return;
    }

    const host = titleElement || cell;
    let icon = host.querySelector('.potts-modern-fact-icon');

    if (!icon) {
      icon = document.createElement('span');
      icon.className = 'potts-modern-fact-icon';
      icon.setAttribute('aria-hidden', 'true');
      host.insertBefore(icon, host.firstChild);
    }

    icon.setAttribute('data-potts-icon', iconKey);
    icon.style.setProperty('--potts-fact-icon', 'var(--potts-icon-' + iconKey + ')');

    if (titleElement) {
      titleElement.classList.add('potts-fact-title-with-icon');
      normaliseEventTitlePanel(titleElement);
    }
  }


  function buildDefinitiveFactTitlePanel(cell, label, sourceElement) {
    let panel = null;

    try {
      panel = cell.querySelector(':scope > .potts-event-title-panel');
    } catch (error) {
      panel = Array.from(cell.children || []).find(function (child) {
        return child.classList && child.classList.contains('potts-event-title-panel');
      }) || null;
    }

    // Remove duplicate or nested title panels left by earlier releases.
    Array.from(cell.querySelectorAll('.potts-event-title-panel')).forEach(function (candidate) {
      if (candidate !== panel) {
        const text = candidate.querySelector('.potts-event-title-text');
        if (panel && text && !panel.querySelector('.potts-event-title-text')) {
          panel.appendChild(text);
        }
        candidate.remove();
      }
    });

    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'potts-event-title-panel';
      cell.insertBefore(panel, cell.firstChild);
    }

    // Always rebuild the visible title text. Earlier versions could leave the
    // panel and icon in place while the copied label span was hidden or
    // removed during a second enhancement pass.
    const visibleLabel = originalFactLabel(cell, label, sourceElement);
    panel.setAttribute('data-potts-event-title', visibleLabel);

    let labelText = panel.querySelector(':scope > .potts-event-title-text');
    if (!labelText) {
      labelText = document.createElement('span');
      labelText.className = 'potts-event-title-text';
      panel.appendChild(labelText);
    }
    labelText.classList.remove('potts-original-fact-title', 'potts-legacy-fact-symbol');
    labelText.removeAttribute('aria-hidden');
    labelText.textContent = visibleLabel;
    labelText.style.setProperty('display', 'inline', 'important');
    labelText.style.setProperty('visibility', 'visible', 'important');
    labelText.style.setProperty('opacity', '1', 'important');
    labelText.style.setProperty('color', 'var(--potts-ink)', 'important');

    // Apply these few structural styles inline with !important.  The title
    // panel must remain defined even when webtrees or a cached stylesheet
    // applies more specific table-cell rules.
    const styles = {
      display: 'inline-flex',
      'align-items': 'center',
      'justify-content': 'center',
      gap: '.4rem',
      width: 'auto',
      'max-width': 'calc(100% - 1rem)',
      'min-height': '2.25rem',
      margin: '.55rem auto .8rem',
      padding: '.42rem .85rem',
      'box-sizing': 'border-box',
      background: 'transparent',
      'background-image': 'none',
      border: '0',
      'border-radius': '0',
      'box-shadow': 'none',
      color: 'var(--potts-ink)',
      'font-weight': '800',
      'line-height': '1.2',
      'text-align': 'center',
      position: 'relative',
      float: 'none'
    };

    Object.entries(styles).forEach(function (entry) {
      panel.style.setProperty(entry[0], entry[1], 'important');
    });

    if (sourceElement && sourceElement !== panel && !panel.contains(sourceElement)) {
      sourceElement.classList.add('potts-original-fact-title');
      sourceElement.setAttribute('aria-hidden', 'true');
      sourceElement.style.setProperty('display', 'none', 'important');
    }

    // Third-party historic facts can leave the same TYPE label in more than
    // one text node. Keep the new panel and remove only exact duplicate labels
    // from the summary cell, leaving the event description and age untouched.
    const duplicateWalker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        const parent = node.parentElement;

        if (!parent || panel.contains(parent)) {
          return NodeFilter.FILTER_REJECT;
        }

        if (parent.closest('a, button, input, select, textarea, .potts-fact-actions, .wt-fact-age, [class*="fact-age"]')) {
          return NodeFilter.FILTER_REJECT;
        }

        return cleanRelationshipLabel(node.nodeValue || '') === label
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT;
      }
    });
    const duplicateNodes = [];
    let duplicateNode = duplicateWalker.nextNode();

    while (duplicateNode) {
      duplicateNodes.push(duplicateNode);
      duplicateNode = duplicateWalker.nextNode();
    }

    duplicateNodes.forEach(function (node) {
      const parent = node.parentElement;
      const parentText = parent ? cleanRelationshipLabel(parent.textContent || '') : '';

      if (parent && parent !== cell && parentText === label && !parent.querySelector('a, button, input, select, textarea')) {
        parent.classList.add('potts-original-fact-title');
        parent.setAttribute('aria-hidden', 'true');
        parent.style.setProperty('display', 'none', 'important');
      } else {
        node.nodeValue = '';
      }
    });

    normaliseEventTitlePanel(panel);

    // Rebuild the panel as one clean flex row. Earlier releases could leave
    // an empty line box or stale node in the title panel, which made the icon
    // appear centred between the visible title and a blank second line.
    const cleanIcon = panel.querySelector(':scope > .potts-modern-fact-icon');
    const cleanLabel = panel.querySelector(':scope > .potts-event-title-text');
    if (cleanIcon && cleanLabel) {
      panel.replaceChildren(cleanIcon, cleanLabel);
    } else if (cleanLabel) {
      panel.replaceChildren(cleanLabel);
    }

    panel.style.setProperty('display', 'inline-flex', 'important');
    panel.style.setProperty('flex-direction', 'row', 'important');
    panel.style.setProperty('flex-wrap', 'nowrap', 'important');
    panel.style.setProperty('align-items', 'center', 'important');
    panel.style.setProperty('justify-content', 'center', 'important');
    panel.style.setProperty('height', 'auto', 'important');
    panel.style.setProperty('min-height', '0', 'important');
    panel.style.setProperty('max-height', 'none', 'important');
    panel.style.setProperty('line-height', '1', 'important');

    cleanLabel?.style.setProperty('display', 'inline-flex', 'important');
    cleanLabel?.style.setProperty('align-items', 'center', 'important');
    cleanLabel?.style.setProperty('height', 'auto', 'important');
    cleanLabel?.style.setProperty('min-height', '0', 'important');
    cleanLabel?.style.setProperty('line-height', '1.1', 'important');
    cleanLabel?.style.setProperty('white-space', 'normal', 'important');

    return panel;
  }

  function markFactRow(first, detailCells, titleElement, label) {
    const visualRow = first.parentElement;

    if (visualRow) {
      visualRow.classList.add('potts-top-level-fact-row');
    }

    first.classList.add('potts-fact-summary-cell');
    first.setAttribute('data-potts-fact-title', originalFactLabel(first, label, titleElement));
    first.style.setProperty('background-color', 'var(--potts-fact-label-surface, #f2eadb)', 'important');
    clearLegacyCellColours(first, 'potts-fact-title');

    const definitiveTitle = buildDefinitiveFactTitlePanel(first, label, titleElement);
    definitiveTitle.classList.remove('potts-fact-title', 'potts-fact-title-with-icon');

    addModernFactIcon(first, definitiveTitle, label);

    detailCells.forEach(function (cell) {
      cell.classList.add('potts-fact-detail-cell');
      cell.style.setProperty('background-color', 'var(--potts-fact-detail-surface, rgba(255,255,255,0.94))', 'important');
      cell.style.setProperty('background-image', 'none', 'important');
    });
  }

  function enhanceFactCells() {
    if (!isIndividualPage()) {
      return;
    }

    const factRoot = getFactsRoot();

    if (!factRoot) {
      return;
    }

    factRoot.classList.add('potts-facts-root');

    // Historical Facts includes age information in its generated TYPE value.
    // Convert its marker before reading headings so module execution order can
    // never expose the marker or make the theme copy it into the title panel.
    formatHistoricalAgeMarkers(factRoot);

    // Read headings before updating rows to avoid repeated layouts.
    Array.from(factRoot.querySelectorAll('tr')).map(function (row) {
      // Related-person and associate events can contain their own tables
      // inside the detail cell of a primary fact. They are supporting
      // information, not separate top-level facts, so leave them untouched.
      if (row.closest('.potts-fact-detail-cell, .potts-related-facts-table')) {
        return;
      }

      const cells = Array.from(row.children).filter(function (element) {
        return element.matches && element.matches('td, th');
      });

      if (cells.length < 2) {
        return;
      }

      const label = factLabelFor(cells[0]) || compactFactHeading(cells[0]);
      const rowText = normalise(row.innerText || row.textContent || '');

      if (!label || rowText.includes('associated events') || rowText.includes('historic events')) {
        return;
      }

      let titleElement = null;

      cells[0].querySelectorAll('div, span, strong, b').forEach(function (candidate) {
        if (!titleElement && factLabelFor(candidate) === label) {
          const text = cleanRelationshipLabel(candidate.innerText || candidate.textContent || '');
          if (text.length <= label.length + 4) {
            titleElement = candidate;
          }
        }
      });

      return { row, cells, label, titleElement };
    }).filter(Boolean).forEach(function (fact) {
      const { row, cells, label } = fact;

      // A preceding primary row may just have marked this nested row.
      if (row.closest('.potts-fact-detail-cell, .potts-related-facts-table')) {
        return;
      }

      const titleElement = fact.titleElement || ensureFactTitleElement(cells[0], label);
      markFactRow(cells[0], cells.slice(1), titleElement, label);
    });

    // Xenea sometimes renders the same layout with nested divs rather than a
    // recognisable facts table. Find the compact event title and work outwards.
    factRoot.querySelectorAll('.descriptionbox, .wt-fact-label, div, span, strong').forEach(function (element) {
      if (element.closest('.potts-fact-detail-cell, .potts-related-facts-table')) {
        return;
      }

      // Conventional facts tables have already been handled above. Running
      // the broad DIV fallback inside the same table can mistake the filter
      // controls for a fact and place the first Birth heading above them.
      if (element.closest('table.wt-facts-table, table.facts_table')) {
        return;
      }

      const cell = findVisualCell(element);

      if (!cell || cell.classList.contains('potts-fact-summary-cell')) {
        return;
      }

      if (cell.hasAttribute('colspan') || cell.querySelector('input[type="checkbox"]')) {
        return;
      }

      const parent = cell.parentElement;
      const siblings = parent ? Array.from(parent.children || []) : [];
      const index = siblings.indexOf(cell);

      // A real fact summary is the first visual cell in a row/container and
      // has one or more detail cells beside it. This prevents dates,
      // associates and linked people inside the detail area from becoming
      // miniature fact cards.
      if (index !== 0) {
        return;
      }

      const detailCells = siblings.slice(1);

      if (detailCells.length === 0) {
        return;
      }

      const label = factLabelFor(element) || compactFactHeading(cell);

      if (!label || label === 'fact or event' || label.length > 60) {
        return;
      }

      const cleaned = cleanRelationshipLabel(element.innerText || element.textContent || '');

      if (cleaned.length > label.length + 4) {
        return;
      }

      const titleElement = ensureFactTitleElement(cell, label) || element;
      markFactRow(cell, detailCells, titleElement, label);
    });
  }


  /*
   * v0.9.5: keep related and associate events inside a fact detail area
   * compact. These nested tables are supporting information and must not be
   * enhanced as standalone fact cards.
   */
  function resetNestedFactEnhancements() {
    const main = getFactsRoot();

    if (!main) {
      return;
    }

    main.querySelectorAll('.potts-fact-detail-cell').forEach(function (detailCell) {
      detailCell.querySelectorAll('table').forEach(function (table) {
        table.classList.add('potts-related-facts-table');
      });

      detailCell.querySelectorAll('.potts-fact-summary-cell, .potts-fact-detail-cell').forEach(function (nestedCell) {
        nestedCell.classList.remove('potts-fact-summary-cell', 'potts-fact-detail-cell');
        nestedCell.removeAttribute('data-potts-fact-type');
        ['background-color', 'background-image', 'border', 'border-color', 'border-radius', 'box-shadow'].forEach(function (property) {
          nestedCell.style.removeProperty(property);
        });
      });

      detailCell.querySelectorAll('.potts-fact-title, .potts-fact-title-with-icon').forEach(function (title) {
        title.classList.remove('potts-fact-title', 'potts-fact-title-with-icon');
        ['background-color', 'background-image', 'border', 'border-radius', 'box-shadow'].forEach(function (property) {
          title.style.removeProperty(property);
        });
      });

      detailCell.querySelectorAll('.potts-modern-fact-icon').forEach(function (icon) {
        icon.remove();
      });

      detailCell.querySelectorAll('.potts-legacy-fact-symbol').forEach(function (symbol) {
        symbol.classList.remove('potts-legacy-fact-symbol');
        symbol.removeAttribute('aria-hidden');
        ['display', 'visibility', 'width', 'height', 'overflow'].forEach(function (property) {
          symbol.style.removeProperty(property);
        });
      });
    });
  }


  /*
   * v0.9.3: reliable fact icon rendering.
   *
   * Some Xenea fact rows are assembled from a mixture of table cells, nested
   * divs and legacy icon markup.  Earlier versions relied on a CSS custom
   * property for the mask image.  On Jason's site the event cells were found
   * and restyled, but the mask was not painted.  Apply the SVG data URI
   * directly to each icon and remove the old decorative symbol more firmly.
   */
  function factIconColour(label) {
    if ([
      'marriage', 'engagement', 'property', 'will', 'probate',
      'sporting', 'sports', 'sport'
    ].includes(label)) {
      return 'var(--potts-gold)';
    }

    if ([
      'death', 'burial', 'cremation', 'religion', 'ordination',
      'confirmation', 'blessing'
    ].includes(label)) {
      return 'var(--potts-green)';
    }

    if ([
      'occupation', 'residence', 'address', 'e-mail address',
      'email address', 'phone', 'telephone', 'military service',
      'photo', 'family photo'
    ].includes(label)) {
      return 'var(--potts-blue-dark)';
    }

    return 'var(--potts-blue)';
  }

  function hardHideLegacyFactSymbols(cell, titleElement) {
    const protectedSelector = 'a, button, input, select, textarea, .potts-modern-fact-icon';

    cell.querySelectorAll('.wt-fact-icon').forEach(function (symbol) {
      // Third-party modules can legitimately use webtrees' standard
      // .wt-fact-icon class for clickable fact actions (for example the
      // Repository Hierarchy copy/paste citation controls).  Never hide an
      // icon that belongs to an actionable link/button.
      if (symbol.closest('a, button, input, select, textarea') || isFactActionControl(symbol)) {
        symbol.classList.remove('potts-legacy-fact-symbol');
        symbol.removeAttribute('aria-hidden');
        symbol.style.removeProperty('display');
        symbol.style.removeProperty('visibility');
        return;
      }

      symbol.classList.add('potts-legacy-fact-symbol');
      symbol.setAttribute('aria-hidden', 'true');
      symbol.style.setProperty('display', 'none', 'important');
    });

    cell.querySelectorAll('img, svg, i, [class*="icon"], [class*="fa-"]').forEach(function (candidate) {
      if (candidate.classList.contains('potts-modern-fact-icon')) {
        return;
      }

      if (titleElement && titleElement.contains(candidate)) {
        return;
      }

      if (candidate.closest(protectedSelector) || isFactActionControl(candidate)) {
        return;
      }

      if (candidate.closest('.potts-original-fact-title, .potts-legacy-fact-symbol')) {
        return;
      }

      const rect = candidate.getBoundingClientRect();
      const compact = (rect.width === 0 || rect.width <= 96) && (rect.height === 0 || rect.height <= 96);

      if (compact) {
        candidate.classList.add('potts-legacy-fact-symbol');
        candidate.setAttribute('aria-hidden', 'true');
        candidate.style.setProperty('display', 'none', 'important');
      }
    });

    const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node = walker.nextNode();

    while (node) {
      nodes.push(node);
      node = walker.nextNode();
    }

    nodes.forEach(function (textNode) {
      const parent = textNode.parentElement;
      const value = String(textNode.nodeValue || '').trim();

      if (!value || !parent || parent.closest(protectedSelector)) {
        return;
      }

      if (titleElement && titleElement.contains(parent)) {
        return;
      }

      // Remove standalone emoji/ornament glyphs while retaining ages, labels
      // and punctuation that form part of genuine fact information.
      if (value === '&' || value === '&amp;' || (value.length <= 8 && !/[A-Za-z0-9]/.test(value) && /[^\u0000-\u007F]/.test(value))) {
        textNode.nodeValue = '';
      }
    });
  }

  function isFactActionControl(element) {
    if (!(element instanceof Element)) {
      return false;
    }

    // webtrees and third-party modules do not all render fact controls with
    // the same icon class.  After a tab/AJAX refresh the visible link can also
    // be rebuilt before its icon/title is fully initialised.  Protect controls
    // by their action host, route/data attributes and common icon variants
    // rather than relying only on English labels.
    if (element.closest(
      '.wt-fact-edit-links, .wt-fact-actions, [class*="fact-edit"], ' +
      '[class*="fact-action"], .wt-edit-menu, .wt-action-links'
    )) {
      return true;
    }

    const control = element.closest('a, button');

    if (!control) {
      return false;
    }

    if (control.querySelector(
      '.wt-icon-edit, .wt-icon-copy, .wt-icon-delete, ' +
      '[class*="icon-edit"], [class*="icon-copy"], [class*="icon-delete"], ' +
      '[class*="icon-remove"], [class*="icon-unlink"]'
    )) {
      return true;
    }

    const hint = normalise([
      control.getAttribute('href') || '',
      control.getAttribute('title') || '',
      control.getAttribute('aria-label') || '',
      control.getAttribute('data-bs-title') || '',
      control.getAttribute('data-wt-confirm') || '',
      control.getAttribute('data-action') || '',
      control.className || '',
      control.textContent || ''
    ].join(' '));

    // Repository Hierarchy (and similar modules) can supply source-citation
    // actions without native webtrees fact-action classes.  Recognise its
    // route/data signatures explicitly so the Potts legacy-artwork cleanup
    // never mistakes the paste icon for decorative artwork.  This is
    // especially important when webtrees rebuilds the Facts and Events rows
    // after the Relationship filter is toggled.
    if (/repositoryhierarchy[_\/-](?:copy|paste|delete|sort)[_\/-]citation/.test(hint) ||
        /repositoryhierarchy_(?:copy|paste|delete|sort)_citation/.test(hint)) {
      return true;
    }

    return /(?:^|\b)(?:edit|copy|delete|remove|unlink|paste|citation)(?:\b|$)/.test(hint) ||
      /(?:edit|copy|delete|remove|unlink|paste)[-_\/]/.test(hint);
  }

  function restoreFactActionControls(root) {
    if (!root || !root.querySelectorAll) {
      return;
    }

    root.querySelectorAll('a, button').forEach(function (control) {
      if (!isFactActionControl(control)) {
        return;
      }

      control.classList.remove('potts-legacy-fact-symbol');
      control.removeAttribute('aria-hidden');
      ['display', 'visibility', 'opacity', 'width', 'height', 'overflow'].forEach(function (property) {
        control.style.removeProperty(property);
      });

      control.querySelectorAll('.potts-legacy-fact-symbol').forEach(function (child) {
        child.classList.remove('potts-legacy-fact-symbol');
        child.removeAttribute('aria-hidden');
        ['display', 'visibility', 'opacity', 'width', 'height', 'overflow'].forEach(function (property) {
          child.style.removeProperty(property);
        });
      });
    });
  }

  /*
   * v0.9.7: Xenea sometimes wraps the old decorative event artwork in a
   * harmless link. Earlier cleanup treated every link as protected, which
   * allowed flowers, waves and other legacy symbols to remain. Protect only
   * genuine edit/copy/delete controls and remove every other compact artwork
   * item from the summary cell.
   */
  function stripRemainingLegacyFactArtwork(cell, titleElement) {
    const candidates = cell.querySelectorAll(
      'img, svg, i, [role="img"], [class*="icon"], [class*="fa-"], [style*="background-image"], a'
    );

    candidates.forEach(function (candidate) {
      if (candidate.classList && candidate.classList.contains('potts-modern-fact-icon')) {
        return;
      }

      if (titleElement && (candidate === titleElement || titleElement.contains(candidate))) {
        return;
      }

      if (isFactActionControl(candidate)) {
        return;
      }

      if (candidate.closest('input, select, textarea')) {
        return;
      }

      if (candidate.closest('.potts-original-fact-title, .potts-legacy-fact-symbol')) {
        return;
      }

      const text = String(candidate.textContent || '').trim();
      const graphicElement = candidate.matches('img, svg, i, [role="img"], [class*="icon"], [class*="fa-"]') ||
        (candidate.style.backgroundImage && candidate.style.backgroundImage !== 'none');
      const symbolOnlyLink = candidate.matches('a') && text.length <= 6 && !/[A-Za-z0-9]/.test(text);
      const imageOnlyLink = candidate.matches('a') && candidate.querySelector('img, svg, i, [role="img"], [class*="icon"]') && text.length <= 6;

      // Only measure likely graphics to avoid unnecessary layouts.
      if (!graphicElement && !symbolOnlyLink && !imageOnlyLink) {
        return;
      }

      const rect = candidate.getBoundingClientRect();
      const compact = (rect.width === 0 || rect.width <= 110) && (rect.height === 0 || rect.height <= 110);
      if (compact) {
        candidate.classList.add('potts-legacy-fact-symbol');
        candidate.setAttribute('aria-hidden', 'true');
        candidate.style.setProperty('display', 'none', 'important');
        candidate.style.setProperty('visibility', 'hidden', 'important');
      }
    });

    const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    let node = walker.nextNode();

    while (node) {
      textNodes.push(node);
      node = walker.nextNode();
    }

    textNodes.forEach(function (textNode) {
      const parent = textNode.parentElement;
      const value = String(textNode.nodeValue || '').trim();

      if (!value || !parent || (titleElement && titleElement.contains(parent)) || isFactActionControl(parent)) {
        return;
      }

      if (value === '&' || value === '&amp;' || (value.length <= 8 && !/[A-Za-z0-9]/.test(value) && /[^\u0000-\u007F]/.test(value))) {
        textNode.nodeValue = '';
      }
    });
  }

  function reliableFactTitle(cell, label) {
    const existing = cell.querySelector(':scope > .potts-event-title-panel, .potts-fact-title');

    if (existing) {
      return existing;
    }

    const candidates = Array.from(cell.querySelectorAll('div, span, strong, b, th, td'));

    const candidate = candidates.find(function (candidate) {
      const text = cleanRelationshipLabel(candidate.innerText || candidate.textContent || '');
      return text === label && text.length <= label.length + 2;
    }) || null;

    if (candidate) {
      candidate.classList.add('potts-fact-title');
      return candidate;
    }

    return ensureFactTitleElement(cell, label);
  }

  function renderReliableFactIcons() {
    const main = getFactsRoot();

    if (!main) {
      return;
    }

    main.querySelectorAll('.potts-fact-summary-cell').forEach(function (cell) {
      let label = factLabelFor(cell) || cleanRelationshipLabel(cell.getAttribute('data-potts-fact-title') || '') || compactFactHeading(cell);
      const type = String(cell.getAttribute('data-potts-fact-type') || '').replace(/-/g, ' ');

      if (!label && type) {
        label = type;
      }

      if (!label) {
        return;
      }

      const titleElement = reliableFactTitle(cell, label);

      if (titleElement && titleElement.classList.contains('potts-event-title-panel')) {
        const visibleLabel = originalFactLabel(cell, label, titleElement);
        let labelText = titleElement.querySelector(':scope > .potts-event-title-text');
        if (!labelText) {
          labelText = document.createElement('span');
          labelText.className = 'potts-event-title-text';
          titleElement.appendChild(labelText);
        }
        labelText.classList.remove('potts-original-fact-title', 'potts-legacy-fact-symbol');
        labelText.removeAttribute('aria-hidden');
        labelText.textContent = visibleLabel;
        labelText.style.setProperty('display', 'inline', 'important');
        labelText.style.setProperty('visibility', 'visible', 'important');
        labelText.style.setProperty('opacity', '1', 'important');
        labelText.style.setProperty('color', 'var(--potts-ink)', 'important');
      }

      hardHideLegacyFactSymbols(cell, titleElement);
      stripRemainingLegacyFactArtwork(cell, titleElement);

      if (settings.SHOW_EVENT_ICONS === '0' || !titleElement) {
        return;
      }

      const iconKey = factIconKeys[label] || 'fact-generic';
      const iconUri = icons[iconKey] || icons['fact-generic'] || '';
      const existingIcons = Array.from(titleElement.querySelectorAll(':scope > .potts-modern-fact-icon'));
      let icon = existingIcons.shift() || null;
      existingIcons.forEach(function (duplicate) { duplicate.remove(); });

      if (!icon) {
        icon = document.createElement('span');
        icon.className = 'potts-modern-fact-icon';
        icon.setAttribute('aria-hidden', 'true');
        titleElement.insertBefore(icon, titleElement.firstChild);
      }

      cell.setAttribute('data-potts-fact-type', label.replace(/[^a-z0-9]+/g, '-'));
      if (titleElement.classList.contains('potts-event-title-panel')) {
        titleElement.classList.remove('potts-fact-title', 'potts-fact-title-with-icon');
      } else {
        titleElement.classList.add('potts-fact-title', 'potts-fact-title-with-icon');
      }

      icon.setAttribute('data-potts-icon', iconKey);
      icon.style.setProperty('display', 'inline-block', 'important');
      icon.style.setProperty('visibility', 'visible', 'important');
      icon.style.setProperty('opacity', '1', 'important');
      icon.style.setProperty('background-color', factIconColour(label), 'important');
      icon.style.setProperty('background-image', 'none', 'important');

      if (iconUri) {
        const value = 'url("' + iconUri + '")';
        icon.style.setProperty('-webkit-mask-image', value, 'important');
        icon.style.setProperty('mask-image', value, 'important');
        icon.style.setProperty('-webkit-mask-repeat', 'no-repeat', 'important');
        icon.style.setProperty('mask-repeat', 'no-repeat', 'important');
        icon.style.setProperty('-webkit-mask-position', 'center', 'important');
        icon.style.setProperty('mask-position', 'center', 'important');
        icon.style.setProperty('-webkit-mask-size', 'contain', 'important');
        icon.style.setProperty('mask-size', 'contain', 'important');
      }

      normaliseEventTitlePanel(titleElement);
    });
  }

  function labelFromText(value) {
    const text = normalise(value);
    const knownLabels = Object.keys(labels).sort(function (a, b) {
      return b.length - a.length;
    });

    for (const label of knownLabels) {
      if (text === label || text.startsWith(label + ' ') || text.endsWith(' ' + label)) {
        return label;
      }
    }

    if (/(^|[\/\?&=#_.-])faqs?($|[\/\?&=#_.-])/.test(text) ||
        text.includes('frequently-asked') ||
        text.includes('frequently_asked') ||
        text.includes('questions-and-answers')) {
      return 'faq';
    }

    return '';
  }

  function menuCandidateForImage(image) {
    let node = image.parentElement;

    for (let i = 0; node && i < 7; i += 1) {
      const text = normalise(node.innerText || node.textContent || '');
      const label = labelFromText(text);
      const imageCount = node.querySelectorAll ? node.querySelectorAll('img').length : 0;
      const linkCount = node.querySelectorAll ? node.querySelectorAll('a[href]').length : 0;

      // Xenea often places the image and its text in separate links inside a
      // compact TD/DIV. Select the smallest such wrapper, not the whole menu.
      if (label && imageCount >= 1 && imageCount <= 2 && linkCount >= 1 && text.length <= label.length + 12) {
        return { item: node, label: label };
      }

      node = node.parentElement;
    }

    // Some installations keep the wording in the image alt/title attribute.
    const fallback = labelFromText(image.getAttribute('alt') || image.getAttribute('title') || '');
    if (fallback) {
      return { item: image.closest('li, td, .nav-item, .menu-item, div') || image.parentElement, label: fallback };
    }

    return null;
  }

  function lowestCommonAncestor(elements) {
    if (elements.length === 0) {
      return null;
    }

    let node = elements[0].parentElement;

    while (node && !elements.every(function (element) { return node.contains(element); })) {
      node = node.parentElement;
    }

    return node;
  }

  function comparableUrl(value) {
    try {
      const url = new URL(value, window.location.href);
      url.hash = '';
      return url.pathname.replace(/\/+$/, '') + url.search;
    } catch (error) {
      return '';
    }
  }

  function enhanceMenu() {
    const enhancedItems = [];
    const currentUrl = comparableUrl(window.location.href);

    document.querySelectorAll('img').forEach(function (image) {
      const candidate = menuCandidateForImage(image);

      if (!candidate) {
        return;
      }

      const item = candidate.item;
      const label = candidate.label;
      const iconKey = labels[label];
      const icon = icons[iconKey];

      if (!item || !icon || item.classList.contains('potts-modern-menu-item')) {
        return;
      }

      item.classList.add('potts-modern-menu-item');
      item.setAttribute('data-potts-menu-label', label);

      image.classList.add('potts-modern-menu-icon');
      image.setAttribute('src', icon);
      image.setAttribute('alt', '');
      image.setAttribute('aria-hidden', 'true');
      image.removeAttribute('width');
      image.removeAttribute('height');

      const links = Array.from(item.querySelectorAll('a[href]'));
      links.forEach(function (anchor) {
        anchor.classList.add('potts-modern-menu-link');
        anchor.setAttribute('data-potts-menu-label', label);

        const isCurrent = anchor.getAttribute('aria-current') === 'page' ||
          comparableUrl(anchor.href) === currentUrl;
        anchor.classList.toggle('potts-modern-menu-active', Boolean(isCurrent));
      });

      if (links.some(function (anchor) { return anchor.classList.contains('potts-modern-menu-active'); })) {
        item.classList.add('potts-modern-menu-active');
      }

      enhancedItems.push(item);
    });

    if (enhancedItems.length >= 4) {
      const menuRoot = lowestCommonAncestor(enhancedItems);

      if (menuRoot && menuRoot !== document.body && menuRoot !== document.documentElement) {
        menuRoot.classList.add('potts-modern-icon-menu');
      }
    }
  }



  function enhanceHistoryRegionMenuLink() {
    const headerSelectors = [
      'body > header',
      'header[role="banner"]',
      '.wt-header-wrapper',
      '.wt-header',
      '#header',
      '#top-header',
      '.navbar'
    ].join(', ');

    document.querySelectorAll(headerSelectors + ' a, ' + headerSelectors + ' button, ' + headerSelectors + ' .dropdown-toggle').forEach(function (element) {
      const text = normalise(element.textContent || '');

      if (/^History\s*:/i.test(text)) {
        element.classList.add('potts-modern-history-region-link');

        const parent = element.closest('li, .nav-item, .dropdown, .menu-item, td, div');
        if (parent && parent !== document.body) {
          parent.classList.add('potts-modern-history-region-item');
        }
      }
    });
  }

  /*
   * v0.9.6: protect the individual identity area from fact-card styling.
   * Earlier broad selectors could mistake the portrait/name row for a fact.
   */
  function cleanIncorrectFactEnhancements() {
    if (!isIndividualPage()) {
      return;
    }

    document.querySelectorAll('main .potts-fact-summary-cell, main .potts-fact-detail-cell').forEach(function (cell) {
      if (isInsideFactsRoot(cell)) {
        return;
      }

      cell.classList.remove('potts-fact-summary-cell', 'potts-fact-detail-cell');
      cell.removeAttribute('data-potts-fact-type');
      ['background-color', 'background-image', 'border', 'border-color', 'border-radius', 'box-shadow', 'width', 'min-width'].forEach(function (property) {
        cell.style.removeProperty(property);
      });

      cell.querySelectorAll('.potts-modern-fact-icon').forEach(function (icon) {
        icon.remove();
      });

      cell.querySelectorAll('.potts-fact-title, .potts-fact-title-with-icon').forEach(function (title) {
        title.classList.remove('potts-fact-title', 'potts-fact-title-with-icon');
        ['background-color', 'background-image', 'border', 'border-radius', 'box-shadow'].forEach(function (property) {
          title.style.removeProperty(property);
        });
      });
    });

    document.querySelectorAll('main .potts-top-level-fact-row').forEach(function (row) {
      if (!isInsideFactsRoot(row)) {
        row.classList.remove('potts-top-level-fact-row');
      }
    });
  }

  function replaceDefaultSilhouettes(scope = document) {
    const placeholders = window.PottsModernThemePlaceholders || {};

    if (!placeholders.male && !placeholders.female) {
      return;
    }

    let cachedPageGender;

    function pageGender() {
      if (cachedPageGender !== undefined) {
        return cachedPageGender;
      }

      const main = document.querySelector('main') || document.body;
      const names = main ? main.querySelector('#individual-names') : null;
      const text = normalise(names ? names.textContent || '' : '');

      if (text.includes('sex female')) {
        cachedPageGender = 'female';
        return cachedPageGender;
      }
      if (text.includes('sex male')) {
        cachedPageGender = 'male';
        return cachedPageGender;
      }

      cachedPageGender = '';
      return cachedPageGender;
    }

    function inferGender(element) {
      const own = [
        element.getAttribute('class') || '',
        element.getAttribute('src') || '',
        element.getAttribute('alt') || '',
        element.getAttribute('title') || '',
        element.getAttribute('data-sex') || '',
        element.getAttribute('data-gender') || ''
      ].join(' ').toLowerCase();

      // Female first because "female" contains "male".
      if (/female|icon-silhouette[-_\s]?f\b|silhouette[-_\s]?f\b|person_boxf\b|sex[-_\s]?f\b|gender[-_\s]?f\b/.test(own)) {
        return 'female';
      }
      if (/(^|[^a-z])male\b|icon-silhouette[-_\s]?m\b|silhouette[-_\s]?m\b|person_boxm\b|sex[-_\s]?m\b|gender[-_\s]?m\b/.test(own)) {
        return 'male';
      }

      const context = element.closest('[data-sex], [data-gender], .wt-individual-page, .wt-chart-box, .person_box, .person_boxF, .person_boxM, .person_boxNN, .card, .row, main');
      const contextMarker = context ? [
        context.getAttribute('class') || '',
        context.getAttribute('data-sex') || '',
        context.getAttribute('data-gender') || '',
        context.textContent || ''
      ].join(' ').toLowerCase() : '';

      if (/person_boxf\b|female|sex[-_\s]?f\b|gender[-_\s]?f\b|sex female/.test(contextMarker)) {
        return 'female';
      }
      if (/person_boxm\b|(^|[^a-z])male\b|sex[-_\s]?m\b|gender[-_\s]?m\b|sex male/.test(contextMarker)) {
        return 'male';
      }

      return pageGender();
    }

    function isChartSilhouetteReplacementAllowed(element) {
      if (!element) {
        return false;
      }

      return Boolean(
        element.closest('.tv_out, .tv_tree, .tv_box, .wt-chart-box, .person_box, .person_boxF, .person_boxM, .person_boxNN, .pedigree-chart, .hourglass-chart, .fan-chart, .compact-tree, .interactive-tree, .wt-chart')
      );
    }

    function isNarrativeAncestorBookPage() {
      const route = ((window.location.pathname || '') + ' ' + (window.location.search || '')).toLowerCase();

      if (/potts[-_]narrative[-_]ancestor[-_]book/.test(route)) {
        return true;
      }

      const main = document.querySelector('main');

      return Boolean(main && main.querySelector([
        '[data-potts-narrative-ancestor-book]',
        '[class*="potts-narrative-ancestor" i]',
        '[class*="narrative-ancestor-book" i]',
        '[id*="narrative-ancestor-book" i]'
      ].join(', ')));
    }

    function isBookSilhouetteReplacementAllowed(element) {
      if (!element || !isNarrativeAncestorBookPage()) {
        return false;
      }

      const main = document.querySelector('main');

      return Boolean(main && main.contains(element) && !isChartSilhouetteReplacementAllowed(element));
    }

    function isProfileSilhouetteReplacementAllowed(element) {
      // Only replace the main individual portrait placeholder with the large
      // framed artwork. Compact tree/chart silhouettes use a separate simpler
      // icon set and the Narrative Ancestor Book is handled explicitly below.
      if (!element) {
        return false;
      }

      if (isChartSilhouetteReplacementAllowed(element) || isBookSilhouetteReplacementAllowed(element) || element.closest('svg')) {
        return false;
      }

      const main = document.querySelector('main');
      const names = main ? main.querySelector('#individual-names') : null;
      const identity = names ? (names.closest('.row.mb-4') || names.closest('.row')) : null;

      if (identity && identity.contains(element)) {
        return true;
      }

      // Fallback for markup variants where the portrait is outside the names
      // row but still in the main media/profile area near the individual name.
      if (element.closest('.wt-individual-page, .wt-individual, .individual, .media-object, .wt-media-object')) {
        return true;
      }

      return false;
    }

    function variantFor(element) {
      if (isChartSilhouetteReplacementAllowed(element)) {
        return 'chart';
      }

      if (isBookSilhouetteReplacementAllowed(element)) {
        return 'book';
      }

      return 'profile';
    }

    function isReplacementAllowed(element, variant) {
      if (variant === 'chart') {
        return isChartSilhouetteReplacementAllowed(element);
      }

      if (variant === 'book') {
        return isBookSilhouetteReplacementAllowed(element);
      }

      return isProfileSilhouetteReplacementAllowed(element);
    }

    function replacementSource(gender, variant) {
      if (variant === 'chart') {
        if (gender === 'female' && placeholders.chartFemale) {
          return placeholders.chartFemale;
        }

        if (gender === 'male' && placeholders.chartMale) {
          return placeholders.chartMale;
        }

        if (placeholders.chartUnknown) {
          return placeholders.chartUnknown;
        }

        return placeholders.chartMale || placeholders.chartFemale || '';
      }

      // The book uses the same detailed Potts Modern artwork as the main
      // individual portrait. Unknown-sex records retain a neutral compact
      // placeholder rather than being assigned a gender.
      if (gender === 'female' && placeholders.female) {
        return placeholders.female;
      }

      if (gender === 'male' && placeholders.male) {
        return placeholders.male;
      }

      return placeholders.chartUnknown || placeholders.male || placeholders.female || '';
    }

    function replacementClasses(gender, variant) {
      if (variant === 'chart') {
        return ['potts-modern-chart-silhouette', 'potts-modern-chart-silhouette-' + (gender || 'unknown')];
      }

      if (variant === 'book') {
        return ['potts-modern-book-silhouette', 'potts-modern-book-silhouette-' + (gender || 'unknown')];
      }

      return ['potts-modern-silhouette', 'potts-modern-silhouette-' + (gender || 'unknown')];
    }

    function alreadyReplaced(element) {
      return element.classList.contains('potts-modern-silhouette') ||
        element.classList.contains('potts-modern-chart-silhouette') ||
        element.classList.contains('potts-modern-book-silhouette');
    }

    function replaceElementWithImage(element, gender, variant) {
      const source = replacementSource(gender, variant);

      if (!source || alreadyReplaced(element) || !isReplacementAllowed(element, variant)) {
        return;
      }

      const image = document.createElement('img');
      image.src = source;
      image.alt = element.getAttribute('alt') || '';
      image.setAttribute('aria-hidden', element.getAttribute('aria-hidden') || 'true');
      replacementClasses(gender, variant).forEach(function (className) {
        image.classList.add(className);
      });

      const classNames = (element.getAttribute('class') || '').split(/\s+/).filter(Boolean);
      classNames.forEach(function (className) {
        // Do not carry webtrees' directional icon-flip utility onto the
        // replacement <img>. It is intended for the original icon glyph and
        // can mirror Potts Modern silhouettes in third-party chart modules.
        if (!/silhouette/i.test(className) && className !== 'wt-icon-flip-rtl') {
          image.classList.add(className);
        }
      });

      if (element.getAttribute('title')) {
        image.setAttribute('title', element.getAttribute('title'));
      }

      element.replaceWith(image);
    }

    // webtrees commonly renders the default portrait as an <i> element with
    // icon-silhouette classes. Some installs use upper-case sex suffixes, so
    // use JavaScript class inspection instead of exact CSS selectors.
    Array.from(scope.querySelectorAll('[class*="silhouette" i]')).forEach(function (element) {
      if (!element.matches('i, span, div')) {
        return;
      }

      const classes = (element.getAttribute('class') || '').toLowerCase();

      if (!classes.includes('silhouette')) {
        return;
      }

      replaceElementWithImage(element, inferGender(element), variantFor(element));
    });

    // Some themes/modules render a real <img> placeholder instead. Keep the
    // scope narrow: profile, chart and Potts Narrative Ancestor Book only.
    Array.from(scope.querySelectorAll('img')).forEach(function (image) {
      if (!(image instanceof HTMLImageElement) || alreadyReplaced(image)) {
        return;
      }

      const marker = [
        image.getAttribute('class') || '',
        image.getAttribute('src') || '',
        image.getAttribute('alt') || '',
        image.getAttribute('title') || ''
      ].join(' ').toLowerCase();

      if (!marker.includes('silhouette')) {
        return;
      }

      const gender = inferGender(image) || 'unknown';
      const variant = variantFor(image);

      if (!isReplacementAllowed(image, variant)) {
        return;
      }

      const source = replacementSource(gender, variant);

      if (!source) {
        return;
      }

      if (!image.dataset.pottsOriginalSilhouette) {
        image.dataset.pottsOriginalSilhouette = image.getAttribute('src') || '';
      }

      image.removeAttribute('srcset');
      image.src = source;
      replacementClasses(gender, variant).forEach(function (className) {
        image.classList.add(className);
      });
      image.removeAttribute('width');
      image.removeAttribute('height');
    });
  }

  function enhanceIndividualIdentityCard() {
    if (!isIndividualPage()) {
      return;
    }

    const main = document.querySelector('main');
    const names = main ? main.querySelector('#individual-names') : null;

    if (!names) {
      return;
    }

    main.querySelectorAll('.potts-owner-identity').forEach(function (element) {
      element.classList.remove('potts-owner-identity');
    });

    let identity = names.closest('.row.mb-4') || names.closest('.row');

    if (!identity) {
      return;
    }

    identity.classList.add('potts-individual-identity');
    names.classList.add('potts-individual-names');

    Array.from(identity.children).forEach(function (child) {
      if (child === names) {
        return;
      }

      if (child.querySelector('.img-thumbnail, .carousel, .wt-individual-silhouette')) {
        child.classList.add('potts-individual-media');
      }

      const hasRelationshipLink = (child.matches('a[href]') ? [child] : Array.from(child.querySelectorAll('a[href]')))
        .some(function (link) {
          return (link.getAttribute('href') || '').toLowerCase().includes('relationship');
        });

      if (hasRelationshipLink) {
        child.classList.add('potts-individual-relationship');
      }

      const childText = normalise(child.textContent || '');

      if (childText.includes('relationship to') || childText.includes('this is you')) {
        child.classList.add('potts-individual-relationship');
      }
    });

    Array.from(identity.querySelectorAll('a, button')).forEach(function (control) {
      if (!/^edit\b/.test(normalise(control.textContent || ''))) {
        return;
      }

      const directChild = Array.from(identity.children).find(function (child) {
        return child.contains(control);
      });
      const actionContainer = control.closest('.dropdown, .btn-group') || control.parentElement;

      actionContainer?.classList.add('potts-individual-actions');

      if (directChild && directChild !== names && !directChild.contains(names) &&
          !directChild.classList.contains('potts-individual-relationship')) {
        directChild.classList.add('potts-individual-actions-host');
      }
    });
  }

  function enhanceIndividualRelationshipPanel() {
    if (!isIndividualPage()) {
      return;
    }

    const main = document.querySelector('main');
    const names = main ? main.querySelector('#individual-names') : null;
    if (!main || !names) {
      return;
    }

    main.querySelectorAll('.potts-individual-relationship-row, .potts-individual-relationship-node').forEach(function (element) {
      element.classList.remove('potts-individual-relationship-row', 'potts-individual-relationship-node');
    });

    // webtrees renders the visible individual title above the portrait/name
    // row. Using #individual-names here made the common ancestor encompass
    // the sidebar, portrait and tabs, which reversed their mobile order.
    const heading = main.querySelector('.wt-page-title, h1') ||
      names.querySelector('h1, h2, .wt-page-title') || names;

    let titleBranch = heading;
    let layout = heading.parentElement;

    while (layout && layout !== main) {
      const relationshipBranch = Array.from(layout.children).find(function (child) {
        if (child === titleBranch || child.contains(heading)) {
          return false;
        }

        const text = normalise(child.textContent || '');
        return text.includes('relationship to') &&
          (text.includes('view relationship') || text.includes('no relationship could be found') || text.includes('this is you'));
      });

      if (relationshipBranch) {
        layout.classList.add('potts-individual-relationship-row');
        titleBranch.classList.add('potts-individual-title-branch');
        relationshipBranch.classList.add('potts-individual-relationship-panel');
        break;
      }

      titleBranch = layout;
      layout = layout.parentElement;
    }
  }


  function elementHasSeveralTabLabels(element) {
    if (!element || !element.querySelectorAll) {
      return false;
    }

    const expected = [
      'facts and events', 'families', 'stories', 'sources', 'notes',
      'album', 'interactive tree', 'places', 'family books'
    ];
    const text = normalise(element.textContent || '');
    let count = 0;

    expected.forEach(function (label) {
      if (text.includes(label)) {
        count += 1;
      }
    });

    return count >= 4;
  }

  function findIndividualTabs(main) {
    const nativeTabs = main.querySelector('#individual-tabs > .nav, .wt-tabs-individual > .nav');

    if (nativeTabs) {
      return nativeTabs;
    }

    const candidates = Array.from(main.querySelectorAll('a, button')).filter(function (element) {
      return normalise(element.textContent || '').startsWith('facts and events');
    });

    for (const candidate of candidates) {
      let node = candidate.parentElement;

      for (let i = 0; node && node !== main && i < 7; i += 1) {
        if (elementHasSeveralTabLabels(node)) {
          const rect = node.getBoundingClientRect();

          if (rect.width > 260 && rect.height < 220) {
            return node;
          }
        }

        node = node.parentElement;
      }
    }

    return null;
  }

  function findFamilyNavigator(main) {
    const nativeNavigator = main.querySelector('.wt-family-navigator');

    if (nativeNavigator) {
      return nativeNavigator;
    }

    const heading = Array.from(main.querySelectorAll('button, [role="button"], h2, h3, h4')).find(function (element) {
      return normalise(element.textContent || '') === 'family navigator';
    });

    if (!heading) {
      return null;
    }

    return heading.closest('.accordion-item, section, aside, .card') || heading.parentElement;
  }

  function findCheckboxFilter(main) {
    const checkbox = main.querySelector('input[type="checkbox"]');

    if (!checkbox) {
      return null;
    }

    let node = checkbox.parentElement;
    let fallback = null;

    for (let i = 0; node && node !== main && i < 8; i += 1) {
      const checkboxCount = node.querySelectorAll('input[type="checkbox"]').length;
      const text = normalise(node.textContent || '');

      if (checkboxCount >= 2 && text.length < 250) {
        fallback = node;
        const style = window.getComputedStyle(node);
        const backgroundVisible = style.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
          style.backgroundColor !== 'transparent';

        if (backgroundVisible || parseFloat(style.paddingTop || '0') > 4) {
          return node;
        }
      }

      node = node.parentElement;
    }

    return fallback;
  }

  function findIndividualContentPanel(main, filter) {
    if (!filter) {
      return null;
    }

    const fact = main.querySelector('.wt-facts-table, table.facts_table, .potts-fact-summary-cell');
    let node = filter.parentElement;
    let fallback = null;

    for (let i = 0; node && node !== main && i < 10; i += 1) {
      if (!fact || node.contains(fact)) {
        fallback = node;
        const style = window.getComputedStyle(node);
        const hasBorder = [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth]
          .some(function (value) { return parseFloat(value || '0') > 0; });
        const rect = node.getBoundingClientRect();

        if (hasBorder && rect.width > 350) {
          return node;
        }
      }

      node = node.parentElement;
    }

    return fallback;
  }

  function enhanceIndividualLayout() {
    if (!isIndividualPage()) {
      return;
    }

    const main = document.querySelector('main');

    if (!main) {
      return;
    }

    const tabs = findIndividualTabs(main);
    const filter = findCheckboxFilter(main);
    const panel = findIndividualContentPanel(main, filter);

    if (tabs) {
      tabs.classList.add('potts-individual-tabs');
    }

    if (filter) {
      filter.classList.add('potts-events-filter');
    }

    if (panel) {
      panel.classList.add('potts-individual-tab-panel');
    }

    const familyNavigator = findFamilyNavigator(main);

    if (tabs && familyNavigator) {
      const tabsRoot = tabs.closest('#individual-tabs, .wt-tabs-individual') || tabs;
      const nativeMainColumn = tabsRoot.closest('.col-sm-8');
      const nativeSidebarColumn = familyNavigator.closest('.col-sm-4');

      if (nativeMainColumn && nativeSidebarColumn && nativeMainColumn.parentElement === nativeSidebarColumn.parentElement) {
        nativeMainColumn.parentElement.classList.add('potts-individual-content-layout');
        nativeMainColumn.classList.add('potts-individual-main-branch');
        nativeSidebarColumn.classList.add('potts-individual-sidebar-branch');
      }

      let layout = tabs.parentElement;

      while (layout && layout !== main && !layout.contains(familyNavigator)) {
        layout = layout.parentElement;
      }

      if (layout) {
        const tabBranch = Array.from(layout.children).find(function (child) {
          return child === tabs || child.contains(tabs);
        });
        const navigatorBranch = Array.from(layout.children).find(function (child) {
          return child === familyNavigator || child.contains(familyNavigator);
        });

        if (tabBranch && navigatorBranch && tabBranch !== navigatorBranch) {
          layout.classList.add('potts-individual-content-layout');
          tabBranch.classList.add('potts-individual-main-branch');
          navigatorBranch.classList.add('potts-individual-sidebar-branch');
        }
      }
    }

    main.querySelectorAll('.wt-family-members, .wt-tab-relatives').forEach(function (familyMembers) {
      familyMembers.classList.add('potts-mobile-families');

      familyMembers.querySelectorAll('table').forEach(function (table) {
        const parentTable = table.parentElement ? table.parentElement.closest('table') : null;

        if (parentTable && familyMembers.contains(parentTable)) {
          return;
        }

        table.classList.add('potts-mobile-family-table');
        Array.from(table.tBodies || []).forEach(function (body) {
          Array.from(body.children).forEach(function (row) {
            if (!row.matches('tr')) {
              return;
            }

            row.classList.add('potts-mobile-family-row');
            Array.from(row.children).forEach(function (cell) {
              if (cell.matches('th, td')) {
                cell.classList.add('potts-mobile-family-cell');
              }
            });
          });
        });
      });
    });
  }

  function positionMobileIndividualSidebar() {
    if (!isIndividualPage()) {
      return false;
    }

    const main = document.querySelector('main');
    const tabs = main ? findIndividualTabs(main) : null;
    const navigator = main ? findFamilyNavigator(main) : null;

    if (!main || !tabs || !navigator) {
      return false;
    }

    const mobile = window.matchMedia('(max-width: 767.98px)').matches;
    const relocated = main.querySelector('.potts-relocated-individual-sidebar');
    const marker = main.querySelector('.potts-individual-sidebar-placeholder');

    if (!mobile) {
      if (relocated && marker && marker.parentNode) {
        marker.parentNode.insertBefore(relocated, marker.nextSibling);
        relocated.classList.remove('potts-relocated-individual-sidebar');
        marker.remove();
      }
      return true;
    }

    if (relocated) {
      return true;
    }

    const tabsRoot = tabs.closest('#individual-tabs, .wt-tabs-individual') || tabs;
    let layout = tabsRoot.parentElement;

    while (layout && layout !== main && !layout.contains(navigator)) {
      layout = layout.parentElement;
    }

    if (!layout) {
      return false;
    }

    const mainBranch = Array.from(layout.children).find(function (child) {
      return child === tabsRoot || child.contains(tabsRoot);
    });
    const sidebarBranch = Array.from(layout.children).find(function (child) {
      return child === navigator || child.contains(navigator);
    });

    if (!mainBranch || !sidebarBranch || mainBranch === sidebarBranch) {
      return false;
    }

    const placeholder = document.createElement('span');
    placeholder.className = 'potts-individual-sidebar-placeholder';
    placeholder.setAttribute('aria-hidden', 'true');
    sidebarBranch.parentNode.insertBefore(placeholder, sidebarBranch);
    sidebarBranch.classList.add('potts-relocated-individual-sidebar');
    mainBranch.append(sidebarBranch);
    return true;
  }

  function watchForMobileIndividualLayout() {
    if (!isMobileIndividualPage()) {
      return;
    }

    const main = document.querySelector('main');

    if (!main || positionMobileIndividualSidebar()) {
      return;
    }

    const observer = new MutationObserver(function () {
      if (positionMobileIndividualSidebar()) {
        observer.disconnect();
      }
    });

    observer.observe(main, { childList: true, subtree: true });
    window.setTimeout(function () {
      observer.disconnect();
    }, 15000);
  }

  function cleanIndividualCarryover() {
    const active = isIndividualPage();
    document.body.classList.toggle('potts-live-individual-page', active);

    document.querySelectorAll('.potts-stale-individual-only').forEach(function (element) {
      element.classList.remove('potts-stale-individual-only');
    });

    if (active) {
      return;
    }

    document.querySelectorAll(
      '.potts-individual-relationship, .potts-individual-relationship-panel, ' +
      'main div, main section, main article, main aside'
    ).forEach(function (element) {
      const text = normalise(element.textContent || '');
      if (!text.includes('relationship to you') || !text.includes('this is you')) {
        return;
      }

      const smallerMatch = Array.from(element.children).some(function (child) {
        const childText = normalise(child.textContent || '');
        return childText.includes('relationship to you') && childText.includes('this is you');
      });

      if (!smallerMatch) {
        element.classList.add('potts-stale-individual-only');
      }
    });
  }

  function cleanEmptyStoriesScriptLeak() {
    if (!isIndividualPage()) {
      return;
    }

    const main = document.querySelector('main');
    const storiesControl = main ? Array.from(main.querySelectorAll('#individual-tabs a, .wt-tabs-individual a')).find(function (control) {
      return normalise(control.textContent || '') === 'stories';
    }) : null;
    const targetId = storiesControl ? (storiesControl.getAttribute('href') || '').replace(/^#/, '') : '';
    const pane = targetId ? document.getElementById(targetId) : null;

    if (!pane) {
      return;
    }

    const walker = document.createTreeWalker(pane, NodeFilter.SHOW_TEXT);
    const leakedNodes = [];
    let node = walker.nextNode();

    while (node) {
      const text = String(node.nodeValue || '');
      if (text.includes('document.addEventListener') && text.includes('wt-ajax-modal')) {
        leakedNodes.push(node);
      }
      node = walker.nextNode();
    }

    leakedNodes.forEach(function (textNode) {
      textNode.nodeValue = '';
    });
  }

  function applyFamilyPopoverClass(menu) {
    if (!menu || !menu.classList) {
      return;
    }

    menu.classList.add('potts-family-popover');

    // Bootstrap 5 uses CSS custom properties for popovers. Set them directly
    // as well as using the stylesheet so the actual floating panel is opaque.
    menu.style.setProperty('--bs-popover-bg', 'var(--potts-popover-bg, #fffdf8)', 'important');
    menu.style.setProperty('--bs-popover-header-bg', 'var(--potts-popover-header-bg, #e3eadf)', 'important');
    menu.style.setProperty('--bs-popover-body-color', 'var(--potts-popover-text, #26343c)', 'important');
    menu.style.setProperty('--bs-popover-border-color', 'var(--potts-popover-border, rgba(61, 83, 64, 0.24))', 'important');
    menu.style.setProperty('--bs-popover-max-width', '340px', 'important');
    menu.style.setProperty('background-color', 'var(--potts-popover-bg, #fffdf8)', 'important');
    menu.style.setProperty('opacity', '1', 'important');
  }

  function popupCandidates() {
    return Array.from(document.querySelectorAll(
      '.popover.show, .popover[role="tooltip"], .dropdown-menu.show, ' +
      '[role="tooltip"], [role="menu"], [data-popper-placement]'
    ));
  }

  function markPopupForFamilyTrigger(trigger) {
    if (!trigger) {
      return;
    }

    const ids = [
      trigger.getAttribute('aria-describedby'),
      trigger.getAttribute('aria-controls')
    ].filter(Boolean);

    ids.forEach(function (id) {
      const popup = document.getElementById(id);
      if (popup) {
        applyFamilyPopoverClass(popup);
      }
    });

    const cell = trigger.closest('.wt-family-navigator-label, .potts-family-role-cell');
    const triggerRect = (cell || trigger).getBoundingClientRect();

    popupCandidates().forEach(function (popup) {
      if (popup.closest('.wt-family-navigator-label, .potts-family-role-cell')) {
        applyFamilyPopoverClass(popup);
        return;
      }

      const popupRect = popup.getBoundingClientRect();
      const nearby = popupRect.right >= triggerRect.left - 80 &&
        popupRect.left <= triggerRect.right + 140 &&
        popupRect.bottom >= triggerRect.top - 180 &&
        popupRect.top <= triggerRect.bottom + 300;
      const popupText = normalise(popup.textContent || '');
      const looksLikeFamilyPopup = popupText.includes('family') ||
        popupText.includes('parents') || popupText.includes('children') ||
        popupText.includes('siblings');

      if (nearby && looksLikeFamilyPopup) {
        applyFamilyPopoverClass(popup);
      }
    });
  }

  function enhanceFamilyPopovers() {
    popupCandidates().forEach(function (menu) {
      const text = normalise(menu.textContent || '');
      const linkedFromFamilyCell = Boolean(
        document.querySelector(
          '.wt-family-navigator-label[aria-describedby="' + menu.id + '"], ' +
          '.wt-family-navigator-label [aria-describedby="' + menu.id + '"], ' +
          '.potts-family-role-cell[aria-describedby="' + menu.id + '"], ' +
          '.potts-family-role-cell [aria-describedby="' + menu.id + '"]'
        )
      );
      const looksLikeFamilyMenu = linkedFromFamilyCell ||
        text.includes('family') || text.includes('parents') ||
        text.includes('children') || text.includes('siblings');

      if (looksLikeFamilyMenu) {
        applyFamilyPopoverClass(menu);
      }
    });
  }

  function enhanceRelationshipLinks(scope = null) {
    if (!isIndividualPage()) {
      return;
    }

    const main = scope || document.querySelector('main');

    if (!main) {
      return;
    }

    main.querySelectorAll('a[href*="relationship" i]').forEach(function (link) {
      const text = normalise(link.textContent || '');

      if (!text || text.length > 60 || link.closest('.wt-family-navigator')) {
        return;
      }

      link.classList.add('potts-relationship-link', 'potts-relationship-term');

      const summary = link.closest('p') || link.parentElement;
      if (summary) {
        summary.classList.add('potts-relationship-summary');

        summary.querySelectorAll('a').forEach(function (summaryLink) {
          if (summaryLink !== link) {
            summaryLink.classList.add('potts-common-ancestor-link');
          }
        });
      }
    });
  }


  function closestShellContainer(element) {
    if (!element) {
      return null;
    }

    return element.closest('nav, header, .navbar, .wt-header-wrapper, .wt-primary-navigation, .wt-secondary-navigation') || element;
  }

  function enhanceSiteShell() {
    const header = document.querySelector('.wt-header-wrapper, body > header, header[role="banner"], #header');

    if (header) {
      header.classList.add('potts-site-shell');

      const brand = header.querySelector('.wt-site-title, .wt-tree-title, .navbar-brand, h1, .title');
      if (brand) {
        brand.classList.add('potts-site-brand');
      }

      const searchInput = header.querySelector('input[type="search"], input[name="query"], input[name="q"]');
      if (searchInput) {
        const searchForm = searchInput.closest('form') || searchInput.parentElement;
        if (searchForm) {
          searchForm.classList.add('potts-header-search');
        }
      }
    }

    const userMenu = document.querySelector('.wt-user-menu');
    if (userMenu) {
      const container = closestShellContainer(userMenu);
      container.classList.add('potts-utility-nav');
      userMenu.classList.add('potts-utility-menu');
    }

    const genealogyMenu = document.querySelector('.wt-genealogy-menu');
    if (genealogyMenu) {
      const container = closestShellContainer(genealogyMenu);
      container.classList.add('potts-genealogy-nav');
      genealogyMenu.classList.add('potts-genealogy-menu');
    }
  }

  // Use webtrees' own quick-search route rather than guessing from arbitrary links.
  // It identifies the current tree even with multiple trees or URL rewriting disabled.
  function makeTreeTitleClickable(header) {
    const title = header.querySelector('.wt-site-title');
    const form = header.querySelector('form.wt-header-search-form[action]');
    if (!title || !form || title.querySelector('a, button')) {
      return;
    }

    let home;
    try {
      home = new URL(form.getAttribute('action'), window.location.href);
      if (home.origin !== window.location.origin || !/^https?:$/.test(home.protocol)) {
        return;
      }
      const route = home.searchParams.get('route');
      const path = route === null ? home.pathname : route;
      if (!/\/tree\/[^/]+\/search-quick\/?$/.test(path)) {
        return;
      }
      const treePath = path.replace(/\/search-quick\/?$/, '');
      home.hash = '';
      home.search = '';
      if (route === null) {
        home.pathname = treePath;
      } else {
        home.searchParams.set('route', treePath);
      }
    } catch (error) {
      return;
    }

    const link = document.createElement('a');
    link.href = home.href;
    while (title.firstChild) {
      link.appendChild(title.firstChild);
    }
    title.appendChild(link);
    title.classList.add('potts-tree-title-link');
  }

  let mobileNavigation = null;

  function createMobileNavigation() {
    if (mobileNavigation) {
      return mobileNavigation;
    }

    const header = document.querySelector('.wt-header-wrapper');
    const content = header && header.querySelector('.wt-header-content');
    if (!content) {
      return null;
    }
    makeTreeTitleClickable(header);

    // Keep each complete webtrees navigation group intact. Moving the actual
    // elements preserves localised labels, forms, event handlers and POST logout.
    const search = content.querySelector(':scope > .wt-header-search');
    const utility = content.querySelector(':scope > .wt-secondary-navigation');
    const genealogy = content.querySelector(':scope > .wt-primary-navigation');
    if (!genealogy) {
      return null;
    }
    const labels = window.PottsModernThemeLabels || {};
    const layer = document.createElement('div');
    layer.className = 'potts-mobile-menu-layer';
    layer.hidden = true;
    layer.inert = true;

    const backdrop = document.createElement('button');
    backdrop.type = 'button';
    backdrop.className = 'potts-mobile-menu-backdrop';
    backdrop.setAttribute('aria-label', labels.closeMenu || 'Close menu');
    backdrop.tabIndex = -1;

    const drawer = document.createElement('aside');
    drawer.className = 'potts-mobile-menu-drawer';
    drawer.id = 'potts-mobile-menu';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-labelledby', 'potts-mobile-menu-title');

    const drawerHeader = document.createElement('div');
    drawerHeader.className = 'potts-mobile-menu-header';

    const title = document.createElement('strong');
    title.id = 'potts-mobile-menu-title';
    title.textContent = labels.menu || 'Menu';

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'potts-mobile-menu-close';
    closeButton.setAttribute('aria-label', labels.closeMenu || 'Close menu');
    closeButton.innerHTML = '<span aria-hidden="true"></span>';

    const drawerBody = document.createElement('div');
    drawerBody.className = 'potts-mobile-menu-body';

    function section(className, heading) {
      const container = document.createElement('section');
      container.className = 'potts-mobile-menu-section ' + className;
      const label = document.createElement('h2');
      label.textContent = heading;
      container.append(label);
      drawerBody.append(container);
      return container;
    }

    const searchSection = document.createElement('div');
    searchSection.className = 'potts-mobile-menu-search-host';
    if (search) drawerBody.append(searchSection);
    const utilitySection = utility ? section('potts-mobile-menu-utility', labels.accountSettings || 'Account and settings') : null;
    const navigationSection = section('potts-mobile-menu-primary', labels.explore || 'Explore');

    drawerHeader.append(title, closeButton);
    drawer.append(drawerHeader, drawerBody);
    layer.append(backdrop, drawer);
    document.body.append(layer);

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'potts-mobile-menu-toggle';
    toggle.setAttribute('aria-label', labels.openMenu || 'Open menu');
    toggle.setAttribute('aria-controls', drawer.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<span aria-hidden="true"></span>';
    header.append(toggle);

    const positions = [[search, searchSection], [utility, utilitySection], [genealogy, navigationSection]]
      .filter(function (pair) { return pair[0]; })
      .map(function (pair) {
        const marker = document.createComment('potts-mobile-menu-position');
        pair[0].parentNode.insertBefore(marker, pair[0]);
        return { node: pair[0], target: pair[1], marker: marker };
      });
    const mediaQuery = window.matchMedia('(max-width: 1199.98px)');
    let closeTimer = 0;
    let open = false;
    let previouslyFocused = null;

    function moveIntoDrawer() {
      positions.forEach(function (position) { position.target.append(position.node); });
      document.body.classList.add('potts-mobile-navigation-ready');
    }

    function restoreDesktopNavigation() {
      positions.forEach(function (position) {
        if (position.marker.parentNode) {
          position.marker.parentNode.insertBefore(position.node, position.marker.nextSibling);
        }
      });
      document.body.classList.remove('potts-mobile-navigation-ready');
    }

    function closeMenu(restoreFocus, immediate) {
      window.clearTimeout(closeTimer);
      const wasOpen = open;
      open = false;
      layer.classList.remove('is-open');
      toggle.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('potts-mobile-menu-open');
      if (wasOpen && restoreFocus !== false && previouslyFocused instanceof HTMLElement &&
          previouslyFocused.isConnected && previouslyFocused.getClientRects().length) {
        previouslyFocused.focus();
      }
      layer.inert = true;
      if (immediate || !wasOpen) {
        layer.hidden = true;
      } else {
        closeTimer = window.setTimeout(function () {
          if (!open) layer.hidden = true;
        }, 220);
      }
    }

    function openMenu() {
      if (!mediaQuery.matches) return;
      window.clearTimeout(closeTimer);
      previouslyFocused = document.activeElement;
      open = true;
      layer.hidden = false;
      layer.inert = false;
      layer.classList.add('is-open');
      toggle.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      document.body.classList.add('potts-mobile-menu-open');
      closeButton.focus();
    }

    function updateMode() {
      const active = document.activeElement;
      const focusWasInDrawer = drawer.contains(active);
      closeMenu(false, true);
      if (mediaQuery.matches) {
        moveIntoDrawer();
        if (positions.some(function (position) { return position.node.contains(active); })) {
          toggle.focus();
        }
      } else {
        restoreDesktopNavigation();
        if (focusWasInDrawer) {
          if (positions.some(function (position) { return position.node.contains(active); })) {
            active.focus();
          } else {
            const brand = header.querySelector('.wt-site-title a, .wt-secondary-navigation a, .wt-primary-navigation a');
            if (brand) brand.focus();
          }
        }
      }
    }

    toggle.addEventListener('click', function () {
      if (open) closeMenu();
      else openMenu();
    });
    closeButton.addEventListener('click', function () { closeMenu(); });
    backdrop.addEventListener('click', function () { closeMenu(); });

    drawer.addEventListener('click', function (event) {
      const target = event.target instanceof Element ? event.target.closest('a') : null;
      if (target && !target.matches('.dropdown-toggle, [data-bs-toggle="dropdown"]')) {
        closeMenu(false);
      }
    });

    layer.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(drawer.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        .filter(function (element) { return element.tabIndex >= 0 && element.getClientRects().length > 0; });
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', updateMode);
    } else {
      mediaQuery.addListener(updateMode);
    }
    mobileNavigation = { update: updateMode, close: closeMenu };
    updateMode();
    return mobileNavigation;
  }

  function findPhotoRibbon() {
    const explicit = document.querySelector(
      '.wt-photo-strip, .wt-random-media, .wt-media-strip, #random-media, #random_media, ' +
      '#random-media-block, #random_media_block, #media-strip, #photo-strip, ' +
      '.random-media, .random_media, .media-strip, .photo-strip'
    );

    if (explicit) {
      return explicit;
    }

    const mediaImages = Array.from(document.querySelectorAll(
      'img[src*="mediafirewall"], img[src*="media/"], a[href*="mediafirewall"] img, a[href*="mediaviewer"] img'
    ));

    if (mediaImages.length < 5) {
      return null;
    }

    for (const image of mediaImages) {
      let node = image.parentElement;

      for (let depth = 0; node && depth < 5; depth += 1) {
        const count = node.querySelectorAll(
          'img[src*="mediafirewall"], img[src*="media/"], a[href*="mediafirewall"] img, a[href*="mediaviewer"] img'
        ).length;

        if (count >= 5 && count <= 80) {
          return node;
        }

        node = node.parentElement;
      }
    }

    return null;
  }

  function blockHeading(block) {
    if (!block) {
      return '';
    }

    const heading = block.querySelector(
      '.wt-block-header, .wt-side-block-header, .card-header, .blockheader, .block-header, ' +
      '.panel-heading, .box-header, h1, h2, h3'
    );

    return normalise(heading ? heading.textContent : '');
  }

  function classifyHomeBlock(block) {
    if (block && block.querySelector && block.querySelector('.ourfamily-hero')) {
      block.classList.add('potts-home-hero');
    }

    const heading = blockHeading(block);

    if (!heading) {
      return;
    }

    const classes = [
      ['welcome', 'potts-home-welcome'],
      ['at a glance', 'potts-home-glance'],
      ['ourfamily at a glance', 'potts-home-glance'],
      ['statistics', 'potts-home-statistics'],
      ['historical facts', 'potts-home-history'],
      ['slide show', 'potts-home-slideshow'],
      ['slideshow', 'potts-home-slideshow'],
      ['on this day', 'potts-home-on-this-day'],
      ['family history books', 'potts-home-books'],
      ['family books', 'potts-home-books'],
      ['most viewed pages', 'potts-home-most-viewed'],
      ['top surnames', 'potts-home-surnames'],
      ['start exploring', 'potts-home-explore'],
      ['cultural warning', 'potts-home-cultural-warning'],
      ['webtrees modules', 'potts-home-modules'],
      ['modules by', 'potts-home-modules'],
      ['highlights from our story', 'potts-home-history'],
      ['homepage hero', 'potts-home-hero'],
      ['hero banner', 'potts-home-hero'],
      ['ourfamily hero', 'potts-home-hero']
    ];

    for (const pair of classes) {
      if (heading.includes(pair[0])) {
        block.classList.add(pair[1]);
        break;
      }
    }
  }

  function placeHomeHero(main) {
    if (!main) {
      return;
    }

    const hero = main.querySelector('.potts-home-hero');

    if (!hero || hero.classList.contains('potts-home-hero-placed')) {
      return;
    }

    const currentRow = hero.closest('.row');

    if (currentRow && currentRow.parentElement) {
      currentRow.parentElement.insertBefore(hero, currentRow);
    } else if (main.firstElementChild && main.firstElementChild !== hero) {
      main.insertBefore(hero, main.firstElementChild);
    }

    hero.classList.add('potts-home-hero-placed');
  }

  // Potts Hero Slideshow is now an independent module.
  // Potts Modern only detects and places the hero block; the slideshow module
  // owns slide activation, dots, transitions, captions and timing.

  function enhanceOnThisDayEvents(root) {
    const scope = root || document;
    scope.querySelectorAll('.potts-home-on-this-day tr, .potts-home-on-this-day .list-group-item').forEach(function (row) {
      if (!(row instanceof HTMLElement) || row.dataset.pottsEventStyled === '1') {
        return;
      }

      const text = normalise(row.textContent || '');
      let type = '';

      if (/\b(?:birth|born|birthday)\b/.test(text)) {
        type = 'birth';
      } else if (/\b(?:marriage|married|wedding|anniversary)\b/.test(text)) {
        type = 'marriage';
      } else if (/\b(?:death|died|burial|buried)\b/.test(text)) {
        type = 'death';
      }

      if (type !== '') {
        row.classList.add('potts-home-event-' + type);
      }
      row.dataset.pottsEventStyled = '1';
    });
  }

  function installHomepageReveal(root) {
    if (!(root instanceof HTMLElement) || root.dataset.pottsRevealReady === '1') {
      return;
    }

    root.dataset.pottsRevealReady = '1';
    const items = Array.from(root.querySelectorAll(
      '.potts-home-hero-host, .potts-home-intro, .potts-home-blocks .wt-block, ' +
      '.potts-home-blocks .wt-side-block, .potts-home-blocks .card, .potts-home-blocks .panel'
    ));

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      items.forEach(function (item) { item.classList.add('potts-home-revealed'); });
      return;
    }

    items.forEach(function (item, index) {
      if (!(item instanceof HTMLElement)) {
        return;
      }
      item.classList.add('potts-home-reveal');
      item.style.setProperty('--potts-reveal-delay', Math.min(index, 8) * 45 + 'ms');
    });

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          return;
        }
        entry.target.classList.add('potts-home-revealed');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });

    items.forEach(function (item) { observer.observe(item); });
  }

  function enhanceHomePage() {
    const homepage = document.querySelector('[data-potts-homepage]');
    // The PHP view supplies a stable marker in every language. Within that
    // view, classify actual webtrees blocks, not arbitrary nested cards.
    const blocks = homepage
      ? Array.from(homepage.querySelectorAll('.wt-block, .wt-side-block')).filter(function (block) {
          return !block.parentElement.closest('.wt-block, .wt-side-block');
        })
      : Array.from(document.querySelectorAll(
          '.wt-block, .wt-side-block, main .block, main .card, main .panel, main .box'
        ));

    blocks.forEach(classifyHomeBlock);

    const hasHomeMarkers = blocks.some(function (block) {
      return block.classList.contains('potts-home-welcome') ||
        block.classList.contains('potts-home-hero') ||
        block.classList.contains('potts-home-history') ||
        block.classList.contains('potts-home-slideshow') ||
        block.classList.contains('potts-home-on-this-day');
    });

    if (!homepage && !hasHomeMarkers) {
      return;
    }

    document.body.classList.add('potts-home-page');

    const main = document.querySelector('main, #content, #main, #main-content, #page');
    if (main) {
      main.classList.add('potts-home-content');
      placeHomeHero(main);
    }

    const ribbon = findPhotoRibbon();
    if (ribbon) {
      ribbon.classList.add('potts-photo-ribbon');
    }

    enhanceOnThisDayEvents(main || document);
    if (homepage instanceof HTMLElement) {
      installHomepageReveal(homepage);
    }
  }


  function dashboardBlockHeading(block) {
    const heading = block.querySelector(
      '.wt-block-header, .wt-side-block-header, .card-header, .blockheader, .block-header, ' +
      '.panel-heading, .box-header, h1, h2, h3'
    );

    return normalise(heading ? heading.textContent : '');
  }

  function enhanceDashboardPage() {
    const main = document.querySelector('main, #content, #main, #main-content, #page');

    if (!main) {
      return;
    }

    const locationText = (window.location.pathname + ' ' + window.location.search).toLowerCase();
    const blocks = Array.from(main.querySelectorAll(
      '.wt-block, .wt-side-block, main .block, main .card, main .panel, main .box'
    ));
    const headings = blocks.map(dashboardBlockHeading).join(' | ');
    const dashboardByUrl = /(?:my-page|mypage|user-page|my_pages)/.test(locationText);
    const dashboardByBlocks = /(?:welcome |who is online|messages|daily email|my account|default chart)/.test(headings);

    if (main.querySelector('[data-potts-homepage]') || (!dashboardByUrl && !dashboardByBlocks)) {
      document.body.classList.remove('potts-dashboard-page');
      main.classList.remove('potts-dashboard-content');
      return;
    }

    document.body.classList.add('potts-dashboard-page');
    main.classList.add('potts-dashboard-content');

    blocks.forEach(function (block) {
      block.classList.add('potts-dashboard-block');
      const heading = dashboardBlockHeading(block);

      if (/welcome /.test(heading)) {
        block.classList.add('potts-dashboard-account-links');
      }
    });
  }


  function enhanceRecordAndNarrativePages() {
    const main = document.querySelector('main, #content, #main, #main-content, #page');

    if (!main) {
      return;
    }

    const locationText = (window.location.pathname + ' ' + window.location.search).toLowerCase();
    const headingNode = main.querySelector('h1, h2.wt-page-title, .wt-page-title, .page-title');
    const headingText = normalise(headingNode ? headingNode.textContent : document.title);

    const familyPage = Boolean(main.querySelector('.wt-family-members')) ||
      /(?:family\.php|\/family\/|family-page)/.test(locationText);

    const mediaPage = /(?:media\.php|mediaviewer|media-page|\/media\/)/.test(locationText) &&
      !/medialist|media-list/.test(locationText);

    const notePage = /(?:note\.php|shared-note|note-page|\/note\/)/.test(locationText) &&
      !/notelist|note-list/.test(locationText);

    const sourcePage = /(?:source\.php|source-page|\/source\/)/.test(locationText) &&
      !/sourcelist|source-list/.test(locationText);

    const storyPage = Boolean(main.querySelector('.wt-tab-stories')) ||
      /(?:module[^#]*stories|\/stories\/|stories-list)/.test(locationText) ||
      /^stories\b/.test(headingText);

    const recordPage = mediaPage || notePage || sourcePage || Boolean(
      main.querySelector('.wt-page-content > .nav-tabs + .tab-content') &&
      /(?:repository|location|submitter|shared note|media object|source)/.test(headingText)
    );

    document.body.classList.toggle('potts-family-page', familyPage);
    document.body.classList.toggle('potts-media-page', mediaPage);
    document.body.classList.toggle('potts-note-page', notePage);
    document.body.classList.toggle('potts-source-page', sourcePage);
    document.body.classList.toggle('potts-story-page', storyPage);
    document.body.classList.toggle('potts-record-page', recordPage);

    main.classList.toggle('potts-family-content', familyPage);
    main.classList.toggle('potts-record-content', recordPage);

    if (recordPage) {
      const tabs = main.querySelector('.wt-page-content > .nav-tabs');
      const tabContent = main.querySelector('.wt-page-content > .tab-content');

      if (tabs) {
        tabs.classList.add('potts-record-tabs');
      }

      if (tabContent) {
        tabContent.classList.add('potts-record-tab-content');
      }
    }

    if (mediaPage) {
      main.querySelectorAll(
        'img[src*="mediafirewall"], img[src*="mediaviewer"], ' +
        'a[href*="mediafirewall"] img, a[href*="mediaviewer"] img, ' +
        '.wt-media-object img, figure img'
      ).forEach(function (image) {
        image.classList.add('potts-media-image');
      });
    }
  }


  function actionText(element) {
    return normalise(element ? (element.textContent || element.value || element.getAttribute('aria-label') || '') : '');
  }

  function looksLikeEditForm(form, pageByUrl, pageByHeading) {
    if (!(form instanceof HTMLFormElement)) {
      return false;
    }

    if (form.closest('.potts-header-search, .potts-genealogy-nav, .potts-utility-nav')) {
      return false;
    }

    const controls = form.querySelectorAll('input:not([type="hidden"]), select, textarea').length;
    const actions = Array.from(form.querySelectorAll('button, input[type="submit"], input[type="button"], a.btn'));
    const hasEditAction = actions.some(function (element) {
      return /^(?:save|create|add|update|upload|link|unlink|delete|remove|continue|submit|change|copy)\b/.test(actionText(element));
    });
    const formHint = normalise((form.getAttribute('action') || '') + ' ' + (form.id || '') + ' ' + form.className);
    const hinted = /(?:edit|add|create|upload|link|record|fact|media|source|note|family|individual)/.test(formHint);

    return Boolean(form.closest('.modal')) ||
      ((pageByUrl || pageByHeading || hinted) && controls >= 1 && hasEditAction) ||
      (controls >= 4 && hasEditAction && hinted);
  }

  function markRequiredLabels(form) {
    form.querySelectorAll('input[required], select[required], textarea[required], [aria-required="true"]').forEach(function (control) {
      const id = control.getAttribute('id');
      let label = id ? form.querySelector('label[for="' + CSS.escape(id) + '"]') : null;

      if (!label) {
        label = control.closest('.form-group, .mb-3, .row, .potts-form-row')?.querySelector('label, .form-label, .col-form-label') || null;
      }

      if (label) {
        label.classList.add('potts-required-label');
      }
    });
  }

  function markFormActions(form) {
    const actionElements = Array.from(form.querySelectorAll('button, input[type="submit"], input[type="button"], a.btn'));

    actionElements.forEach(function (element) {
      const text = actionText(element);

      if (/^(?:save|create|add|update|upload|link|continue|submit|change|copy)\b/.test(text)) {
        element.classList.add('potts-action-primary');
      } else if (/^(?:delete|remove|unlink|discard)\b/.test(text)) {
        element.classList.add('potts-action-danger');
      } else if (/^(?:cancel|close|back|reset)\b/.test(text)) {
        element.classList.add('potts-action-secondary');
      }
    });

    const groups = new Set();
    actionElements.forEach(function (element) {
      const group = element.closest('.modal-footer, .card-footer, .d-flex, .btn-group, .button-row, .form-actions, .row, .mb-3');
      if (group && group.querySelectorAll('button, input[type="submit"], input[type="button"], a.btn').length >= 2) {
        groups.add(group);
      }
    });

    groups.forEach(function (group) {
      group.classList.add('potts-form-actions');
    });
  }

  function enhanceEditingExperience() {
    const main = document.querySelector('main, #content, #main, #main-content, #page');
    const locationText = (window.location.pathname + ' ' + window.location.search).toLowerCase();
    const headingNode = main ? main.querySelector('h1, .wt-page-title, .page-title, header h1') : null;
    const headingText = normalise(headingNode ? headingNode.textContent : document.title);
    const pageByUrl = /(?:action=edit|action=add|\/edit(?:\/|$)|\/add(?:\/|$)|edit-|add-|create-|upload|link-|change-family|reorder|copy-fact|delete-fact)/.test(locationText);
    const pageByHeading = /^(?:edit|add|create|upload|link|change|copy|delete|remove)\b/.test(headingText);
    const editForms = [];

    document.querySelectorAll('form').forEach(function (form) {
      if (!looksLikeEditForm(form, pageByUrl, pageByHeading)) {
        return;
      }

      form.classList.add('potts-edit-form');
      editForms.push(form);

      form.querySelectorAll('fieldset, .card, .accordion-item').forEach(function (section) {
        if (section.querySelector('input, select, textarea')) {
          section.classList.add('potts-edit-section');
        }
      });

      form.querySelectorAll('.row, .mb-3, .form-group').forEach(function (row) {
        if (row.querySelector('label, .form-label, .col-form-label') && row.querySelector('input, select, textarea, .select2-container, .choices, .ts-wrapper')) {
          row.classList.add('potts-form-row');
        }
      });

      markRequiredLabels(form);
      markFormActions(form);

    });


    const dashboard = document.body.classList.contains('potts-dashboard-page');
    const recordPage = isIndividualPage() || document.body.classList.contains('potts-record-page');

    // An individual page contains a small inline "Fact or event" form for
    // editors. It should be styled as a form, but it must not turn the whole
    // individual record into a narrow edit page. Only dedicated edit routes,
    // edit headings or standalone edit forms should constrain the main page.
    const hasStandaloneEditForm = Boolean(main && editForms.some(function (form) {
      if (!main.contains(form)) {
        return false;
      }

      return !form.closest(
        '.wt-tab-content, .tab-content, #facts_content, [id*="facts_content"], ' +
        '.wt-facts-table, table.facts_table, .wt-individual-page'
      );
    }));

    const editPage = Boolean(
      main &&
      !dashboard &&
      !main.querySelector('[data-potts-homepage]') &&
      (pageByUrl || pageByHeading || (!recordPage && hasStandaloneEditForm))
    );

    document.body.classList.toggle('potts-edit-page', editPage);

    if (main) {
      main.classList.toggle('potts-edit-content', editPage);
    }
  }

  function enhanceStructuredPages() {
    const main = document.querySelector('main, #content, #main, #main-content, #page');

    if (!main) {
      return;
    }

    const locationText = (window.location.pathname + ' ' + window.location.search).toLowerCase();
    const headingNode = main.querySelector('h1, .wt-page-title, .page-title, header h1');
    const headingText = normalise(headingNode ? headingNode.textContent : document.title);

    const chartByUrl = /(?:chart|pedigree|ancestor|descendant|hourglass|fan-chart|relationship)/.test(locationText);
    const chartByHeading = /(?:ancestors|descendants|pedigree|hourglass|relationship chart|family tree)/.test(headingText);
    const chartByMarkup = Boolean(main.querySelector(
      '.wt-chart, .wt-pedigree-chart, .wt-descendants-chart, .wt-hourglass-chart, ' +
      '.wt-ancestors-chart, .wt-relationship-chart, [id*="pedigree"], [id*="descendant"], ' +
      '[id*="ancestor-chart"], [class*="pedigree-chart"], [class*="descendant-chart"]'
    ));

    const listByUrl = /(?:indilist|famlist|sourcelist|medialist|repolist|notelist|placelist|surname|individual-list|family-list|list-page)/.test(locationText);
    const listByHeading = /^(?:individuals|families|surnames|sources|repositories|media objects|shared notes|places|place hierarchy)\b/.test(headingText);
    const listByMarkup = Boolean(main.querySelector(
      '.wt-table-individual, .wt-table-family, .wt-table-source, .wt-table-media, ' +
      '.wt-table-repository, .wt-table-note, .wt-table-location, .dataTables_wrapper, .dt-container'
    ));

    const reportByUrl = /(?:report|reports)/.test(locationText);
    const reportByHeading = /(?:^reports?\b|report options|print\/export)/.test(headingText);
    const reportByMarkup = Boolean(main.querySelector('.wt-report-list, .wt-report-options, [class*="report-list"]'));

    const calendarByUrl = /(?:calendar|anniversary|on-this-day)/.test(locationText);
    const calendarByHeading = /(?:on this day|calendar|anniversaries)/.test(headingText);

    const bookByUrl = /(?:book|chapter)/.test(locationText);
    const bookByMarkup = Boolean(main.querySelector(
      'a[href*="chapter"], [class*="book-contents"], [class*="chapter-list"], ' +
      '[data-chapter], nav[aria-label*="contents" i]'
    ));
    const bookByText = /\bbooks?\b/.test(normalise(
      Array.from(main.querySelectorAll('nav, .breadcrumb, aside')).map(function (element) {
        return element.textContent || '';
      }).join(' ')
    )) && /\bchapter\b/.test(normalise(main.textContent || ''));

    // A homepage may contain a list, chart or book block. None of these
    // turns the containing page into a dedicated chart/list/report view.
    const homepage = Boolean(main.querySelector('[data-potts-homepage]'));
    const chartPage = !homepage && (chartByUrl || chartByHeading || chartByMarkup);
    const listPage = !homepage && !chartPage && (listByUrl || listByHeading || listByMarkup);
    const reportPage = !homepage && !chartPage && (reportByUrl || reportByHeading || reportByMarkup);
    const calendarPage = !homepage && (calendarByUrl || calendarByHeading);
    const bookPage = !homepage && (bookByUrl || bookByMarkup || bookByText);

    document.body.classList.toggle('potts-chart-page', chartPage);
    document.body.classList.toggle('potts-list-page', listPage);
    document.body.classList.toggle('potts-report-page', reportPage);
    document.body.classList.toggle('potts-calendar-page', calendarPage);
    document.body.classList.toggle('potts-book-page', bookPage);

    const structured = chartPage || listPage || reportPage || calendarPage;
    document.body.classList.toggle('potts-structured-page', structured);
    main.classList.toggle('potts-structured-content', structured);
  }


  function closestThemeBlock(element) {
    return element ? element.closest(
      '.wt-block, .wt-side-block, .block, .card, .panel, .box'
    ) : null;
  }

  function enhanceMessagesAndNewsBlocks() {
    document.querySelectorAll('table').forEach(function (table) {
      const headerText = normalise(Array.from(table.querySelectorAll('thead th, tr:first-child th, tr:first-child td')).map(function (cell) {
        return cell.textContent || '';
      }).join(' '));

      const looksLikeMessages = headerText.includes('subject') &&
        (headerText.includes('date sent') || headerText.includes('sent')) &&
        (headerText.includes('delete') || table.querySelector('input[type="checkbox"]'));

      if (!looksLikeMessages) {
        return;
      }

      table.classList.add('potts-message-table');

      const wrapper = table.closest('.table-responsive, .overflow-auto');
      if (wrapper) {
        wrapper.classList.add('potts-message-table-wrap');
      }

      const block = closestThemeBlock(table);
      if (block) {
        block.classList.add('potts-dashboard-messages');
      }

      const headings = Array.from(table.querySelectorAll('thead th, tr:first-child th')).map(function (cell) {
        return String(cell.textContent || '').replace(/\s+/g, ' ').trim();
      });

      table.querySelectorAll('tbody tr').forEach(function (row) {
        row.classList.add('potts-message-row');
        Array.from(row.children).forEach(function (cell, index) {
          if (headings[index]) {
            cell.setAttribute('data-potts-label', headings[index]);
          }
        });
      });
    });

    const blocks = Array.from(document.querySelectorAll(
      '.wt-block, .wt-side-block, main .block, main .card, main .panel, main .box'
    ));

    blocks.forEach(function (block) {
      const heading = blockHeading(block) || dashboardBlockHeading(block);
      const text = normalise(block.textContent || '');
      const isNews = heading === 'news' || heading.startsWith('news ') || text.includes('add a news article');

      if (!isNews) {
        return;
      }

      block.classList.add('potts-home-news');

      block.querySelectorAll('a, button').forEach(function (control) {
        const label = normalise(control.textContent || control.getAttribute('value') || '');

        if (label === 'edit' || label.startsWith('edit ')) {
          control.classList.add('potts-news-edit');
        } else if (label === 'delete' || label.startsWith('delete ')) {
          control.classList.add('potts-news-delete');
        } else if (label.includes('add a news article')) {
          control.classList.add('potts-news-add');
        }
      });

      const content = block.querySelector(
        '.wt-block-content, .wt-side-block-content, .card-body, .blockcontent, .block-content, .panel-body, .box-content'
      );

      if (content) {
        content.classList.add('potts-news-content');
        Array.from(content.children).forEach(function (child) {
          const childText = normalise(child.textContent || '');
          if (childText && !child.matches('script, style') && childText !== 'edit delete add a news article') {
            child.classList.add('potts-news-section');
          }
        });
      }
    });
  }

  function enhanceUtilityPages() {
    const main = document.querySelector('main, #content, #main, #main-content, #page');

    if (!main) {
      return;
    }

    const utilityClasses = [
      'potts-utility-page',
      'potts-auth-page',
      'potts-search-page',
      'potts-contact-page',
      'potts-clippings-page',
      'potts-status-page'
    ];

    function clearUtilityPageClasses() {
      utilityClasses.forEach(function (className) {
        document.body.classList.remove(className);
      });
      main.classList.remove('potts-utility-content');
    }

    // Never treat record pages as utility pages. Earlier route matching looked
    // for fragments such as "cart" anywhere in the URL, so an individual
    // named Carter could be mistaken for the clippings cart. That narrowed the
    // page and pushed the Family navigator below the facts section.
    if (isIndividualPage() || main.querySelector('[data-potts-homepage], .wt-family-navigator, #family-navigator, .wt-individual-page')) {
      clearUtilityPageClasses();
      return;
    }

    const pathSegments = window.location.pathname.toLowerCase().split('/').filter(Boolean);
    const query = new URLSearchParams(window.location.search);
    const routeValues = pathSegments.concat(Array.from(query.values()).map(function (value) {
      return String(value || '').toLowerCase();
    }));

    function hasRouteToken(tokens) {
      return routeValues.some(function (value) {
        return tokens.includes(value);
      });
    }

    const headingNode = main.querySelector('h1, .wt-page-title, .page-title, header h1');
    const headingText = normalise(headingNode ? headingNode.textContent : document.title);

    const authPage = hasRouteToken([
      'login', 'sign-in', 'signin', 'register', 'registration', 'password',
      'forgot', 'reset-password', 'verify-email'
    ]) || /^(?:sign in|log in|register|create an account|reset password|forgotten password|change password)/.test(headingText);

    const searchPage = hasRouteToken(['general-search', 'advanced-search', 'search-page', 'search', 'search.php']) ||
      /^(?:search|general search|advanced search|search results)/.test(headingText);

    const contactPage = hasRouteToken(['contact', 'message', 'send-message', 'user-contact']) &&
      !document.body.classList.contains('potts-dashboard-page');

    const clippingsPage = hasRouteToken(['clippings', 'cart', 'clippings-cart']) || /clippings cart/.test(headingText);
    const statusPage = hasRouteToken([
      'access-denied', 'maintenance', 'error', 'not-found', 'forbidden',
      'unauthorised', 'unauthorized'
    ]) || /(?:access denied|page not found|site unavailable|maintenance|an error occurred|permission denied)/.test(headingText);

    const utilityPage = authPage || searchPage || contactPage || clippingsPage || statusPage;

    document.body.classList.toggle('potts-utility-page', utilityPage);
    document.body.classList.toggle('potts-auth-page', authPage);
    document.body.classList.toggle('potts-search-page', searchPage);
    document.body.classList.toggle('potts-contact-page', contactPage);
    document.body.classList.toggle('potts-clippings-page', clippingsPage);
    document.body.classList.toggle('potts-status-page', statusPage);
    main.classList.toggle('potts-utility-content', utilityPage);

    if (!utilityPage) {
      return;
    }

    main.querySelectorAll('form').forEach(function (form) {
      form.classList.add('potts-utility-form');
    });

    main.querySelectorAll('.alert, .card, .table-responsive, fieldset').forEach(function (panel) {
      panel.classList.add('potts-utility-panel');
    });

    if (searchPage) {
      main.querySelectorAll('table, .list-group, .search-results, [class*="search-result"]').forEach(function (result) {
        result.classList.add('potts-search-results');
      });
    }
  }

  let refreshPending = false;

  function isMobileIndividualPage() {
    return isIndividualPage() && window.matchMedia('(max-width: 767.98px)').matches;
  }

  const mobileFactsBatchSize = 12;

  function mobileFactRowsAvailableForBatching(table) {
    const factRows = directFactRows(table).filter(function (row) {
      return row.classList.contains('potts-mobile-fact-row');
    });

    return factRows.filter(function (row) {
      const inlineDisplay = String(row.style.getPropertyValue('display') || '').toLowerCase();

      return !row.hidden &&
        !row.classList.contains('d-none') &&
        !row.classList.contains('potts-hidden-by-history-filter') &&
        row.getAttribute('aria-hidden') !== 'true' &&
        !(row.classList.contains('collapse') && !row.classList.contains('show')) &&
        inlineDisplay !== 'none';
    });
  }

  function applyMobileFactsBatch(table, button) {
    const allFactRows = directFactRows(table).filter(function (row) {
      return row.classList.contains('potts-mobile-fact-row');
    });
    const factRows = mobileFactRowsAvailableForBatching(table);
    const availableRows = new Set(factRows);
    const storedCount = Number.parseInt(table.dataset.pottsVisibleFacts || '', 10);
    const visibleCount = Number.isFinite(storedCount)
      ? Math.min(Math.max(storedCount, mobileFactsBatchSize), factRows.length)
      : Math.min(mobileFactsBatchSize, factRows.length);
    const labels = window.PottsModernThemeLabels || {};

    table.dataset.pottsVisibleFacts = String(visibleCount);
    let availableIndex = 0;
    allFactRows.forEach(function (row) {
      if (!availableRows.has(row)) {
        row.classList.remove('potts-mobile-batch-hidden');
        return;
      }

      row.classList.toggle('potts-mobile-batch-hidden', availableIndex >= visibleCount);
      availableIndex += 1;
    });

    const allVisible = visibleCount >= factRows.length;
    button.hidden = factRows.length <= mobileFactsBatchSize;
    button.setAttribute('aria-expanded', allVisible ? 'true' : 'false');
    button.textContent = allVisible
      ? (labels.showFewerEvents || 'Show fewer events')
      : (labels.showMoreEvents || 'Show more events');
  }

  function installMobileFactsLimiter() {
    if (!isMobileIndividualPage()) {
      return true;
    }

    const main = document.querySelector('main');
    const root = getFactsRoot();
    const table = primaryFactsTable(root);

    if (!main || !table) {
      return false;
    }

    table.classList.add('potts-mobile-primary-facts');

    const rows = directFactRows(table);

    rows.forEach(function (row) {
      if (row.querySelector('input[type="checkbox"]')) {
        row.classList.add('potts-mobile-facts-filter-row');
      } else if (row.children.length >= 2) {
        row.classList.add('potts-mobile-fact-row');
      }
    });

    let button = main.querySelector('.potts-mobile-facts-toggle');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn potts-mobile-facts-toggle';
      button.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();

        const activeTable = primaryFactsTable(getFactsRoot());
        if (!activeTable) {
          return;
        }

        const factRows = mobileFactRowsAvailableForBatching(activeTable);
        const currentCount = Number.parseInt(activeTable.dataset.pottsVisibleFacts || '', 10) || mobileFactsBatchSize;
        const nextCount = currentCount >= factRows.length
          ? mobileFactsBatchSize
          : Math.min(currentCount + mobileFactsBatchSize, factRows.length);

        activeTable.dataset.pottsVisibleFacts = String(nextCount);
        applyMobileFactsBatch(activeTable, button);
      });
    }

    if (button.previousElementSibling !== table) {
      table.insertAdjacentElement('afterend', button);
    }

    document.body.classList.add('potts-mobile-facts-ready');
    document.body.classList.remove('potts-show-all-mobile-facts');
    applyMobileFactsBatch(table, button);

    return true;
  }



  function factFilterStateByLabel(factRoot, labelWords) {
    if (!factRoot) {
      return true;
    }

    const labelsToFind = labelWords.map(function (value) {
      return normalise(value);
    });

    const checkboxes = Array.from(factRoot.querySelectorAll('input[type="checkbox"]'));
    for (const checkbox of checkboxes) {
      let labelText = '';
      const explicitLabel = checkbox.id ? factRoot.querySelector('label[for="' + CSS.escape(checkbox.id) + '"]') : null;
      const wrappingLabel = checkbox.closest('label');
      const parent = checkbox.parentElement;

      if (explicitLabel) {
        labelText += ' ' + (explicitLabel.textContent || '');
      }
      if (wrappingLabel) {
        labelText += ' ' + (wrappingLabel.textContent || '');
      }
      if (parent) {
        labelText += ' ' + (parent.textContent || '');
      }

      labelText = normalise(labelText);
      if (labelsToFind.some(function (label) { return labelText.includes(label); })) {
        return checkbox.checked;
      }
    }

    return true;
  }

  function rowLooksLikeHistoricalFact(row) {
    if (!row || !row.matches || !row.matches('tr')) {
      return false;
    }

    if (row.querySelector('input[type="checkbox"]')) {
      return false;
    }

    const firstCell = row.querySelector('th, td');
    const firstText = normalise(firstCell ? firstCell.textContent || '' : '');
    const rowClass = normalise(row.className || '');

    if (row.querySelector('.potts-history-event-type, .potts-history-event-age')) {
      return true;
    }

    if (rowClass.includes('histor') || rowClass.includes('history')) {
      return true;
    }

    return firstText.includes('australian history') ||
      firstText.includes('historic event') ||
      firstText.includes('historical event') ||
      firstText.includes('historical fact') ||
      firstText.includes('historical facts');
  }

  function synchroniseHistoricalFactVisibility() {
    if (!isIndividualPage()) {
      return;
    }

    const factRoot = getFactsRoot();
    if (!factRoot) {
      return;
    }

    const showHistorical = factFilterStateByLabel(factRoot, [
      'historic events', 'historical events', 'historical facts', 'historic facts'
    ]);

    factRoot.querySelectorAll('tr').forEach(function (row) {
      if (!rowLooksLikeHistoricalFact(row)) {
        return;
      }

      row.classList.toggle('potts-hidden-by-history-filter', !showHistorical);
      if (!showHistorical) {
        row.style.setProperty('display', 'none', 'important');
      } else {
        row.style.removeProperty('display');
      }
    });
  }

  function makeWideContentTablesScrollable() {
    const locationText = (window.location.pathname + ' ' + window.location.search).toLowerCase();
    const narrativePage = document.body.classList.contains('potts-note-page') ||
      document.body.classList.contains('potts-source-page') ||
      (/(?:note\.php|shared-note|note-page|\/note\/|source\.php|source-page|\/source\/)/.test(locationText) &&
        !/(?:notelist|note-list|sourcelist|source-list)/.test(locationText));

    if (!narrativePage) {
      return;
    }

    const selectors = [
      'main .wt-note table',
      'main .wt-shared-note table',
      'main .wt-source-details table',
      'main .wt-tab-notes table',
      'main .wt-tab-sources table',
      'main .note table',
      'main .shared-note table',
      'main .note-text table',
      'main .card-body table',
      'main .blockcontent table',
      'main .block-content table',
      'main .wt-page-content table'
    ];

    const blockedContexts = [
      'nav', 'header', 'footer', 'form',
      '.wt-menu', '.wt-main-menu', '.potts-nav-dropdown', '.dropdown-menu',
      '.wt-chart', '#tv_tree', '.tv_in', '.tv_out',
      '.wt-calendar-month', '.wt-family-navigator', '.wt-page-options',
      '.wt-facts-table', '.facts_table', '.potts-facts-root',
      '.potts-related-facts-table', '.potts-responsive-facts-table',
      '.potts-mobile-family-table', '.potts-scroll-table'
    ].join(', ');

    Array.from(document.querySelectorAll(selectors.join(', '))).forEach(function (table) {
      if (!(table instanceof HTMLTableElement)) {
        return;
      }

      if (table.closest(blockedContexts) || isInsideFactsRoot(table)) {
        return;
      }

      const rowCount = table.rows ? table.rows.length : 0;
      const columnCount = rowCount > 0
        ? Array.from(table.rows).reduce(function (largest, row) {
          return Math.max(largest, row.cells ? row.cells.length : 0);
        }, 0)
        : 0;

      // Keep tiny two-column definition tables alone, but protect census,
      // transcript and note tables that commonly contain many columns.
      const looksLikeWideContent = columnCount >= 3 || table.scrollWidth > (table.parentElement ? table.parentElement.clientWidth + 8 : 0);
      if (!looksLikeWideContent) {
        return;
      }

      const wrapper = document.createElement('div');
      wrapper.className = 'potts-scroll-table';
      wrapper.setAttribute('tabindex', '0');
      wrapper.setAttribute('role', 'region');
      wrapper.setAttribute('aria-label', 'Scrollable table');

      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
      table.classList.add('potts-scrollable-content-table');
    });
  }

  function cleanLeakedInlineScriptText() {
    const main = document.querySelector('main');
    if (!main) {
      return;
    }

    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        const parent = node.parentElement;
        const text = String(node.nodeValue || '');

        if (!parent || parent.closest('script, style, textarea, code, pre')) {
          return NodeFilter.FILTER_REJECT;
        }

        return text.includes('document.addEventListener') && text.includes('wt-ajax-modal')
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT;
      }
    });

    const nodes = [];
    let node = walker.nextNode();
    while (node) {
      nodes.push(node);
      node = walker.nextNode();
    }

    nodes.forEach(function (textNode) {
      const parent = textNode.parentElement;
      textNode.nodeValue = '';
      if (parent && normalise(parent.textContent || '') === '') {
        parent.classList.add('potts-empty-script-leak');
      }
    });
  }


  function integrateHeroSlideshow() {
    const homepage = document.querySelector('[data-potts-homepage]');
    if (!(homepage instanceof HTMLElement) || homepage.dataset.pottsHeroIntegration !== '1') {
      return;
    }

    const existingHost = homepage.querySelector(':scope > .potts-home-hero-host');
    if (existingHost) {
      return;
    }

    const marker = homepage.querySelector(
      '.potts-hero-slideshow, .ourfamily-hero, [data-potts-hero], [class*="potts-hero"], [id*="potts-hero"], ' +
      '[class*="hero-slideshow"], [id*="hero-slideshow"], [class*="hero_slider"], [id*="hero_slider"]'
    );

    if (!(marker instanceof Element)) {
      return;
    }

    const block = marker.closest('.wt-block, .card, [data-wt-ajax-url]') || marker;
    if (!(block instanceof HTMLElement) || block.closest('.potts-home-intro')) {
      return;
    }

    const oldColumn = block.closest('.wt-main-blocks, .wt-side-blocks');
    const host = document.createElement('div');
    host.className = 'potts-home-hero-host';
    homepage.insertBefore(host, homepage.firstChild);
    host.appendChild(block);

    const intro = homepage.querySelector(':scope > .potts-home-intro');
    if (intro instanceof HTMLElement) {
      host.insertAdjacentElement('afterend', intro);
    }

    if (oldColumn instanceof HTMLElement && oldColumn.querySelectorAll('.wt-block, .card, [data-wt-ajax-url]').length === 0) {
      oldColumn.classList.add('potts-home-empty-column');
    }
    homepage.classList.add('potts-homepage-has-hero');
    installHomepageReveal(homepage);
  }

  function enhanceIndividualFacts() {
    const factsRoot = getFactsRoot();
    restoreFactActionControls(factsRoot);

    if (!isMobileIndividualPage()) {
      const factRows = factsRoot ? factsRoot.querySelectorAll('tr').length : 0;

      if (factRows < 60) {
        resetNestedFactEnhancements();
        enhanceFactCells();
        resetNestedFactEnhancements();
        renderReliableFactIcons();
      }
    }

    // Apply shape and semantic colour after optional reconstruction so its
    // legacy inline parchment colour cannot override event-group colours.
    markResponsiveFactTiles(factsRoot);
    restoreFactActionControls(factsRoot);
    synchroniseHistoricalFactVisibility();
    installMobileFactsLimiter();
  }

  function runEnhancements() {
    refreshPending = false;
    cleanIndividualCarryover();
    enhanceSiteShell();
    createMobileNavigation();
    enhanceHistoryRegionMenuLink();

    if (isIndividualPage()) {
      cleanIncorrectFactEnhancements();
      replaceDefaultSilhouettes();
      enhanceIndividualIdentityCard();
      enhanceIndividualRelationshipPanel();
      enhanceFamilyNavigator();

      enhanceIndividualFacts();
      enhanceIndividualLayout();
      positionMobileIndividualSidebar();
      cleanEmptyStoriesScriptLeak();
      cleanLeakedInlineScriptText();
      enhanceFamilyPopovers();
      enhanceRelationshipLinks();
      return;
    }

    enhanceStructuredPages();
    enhanceDashboardPage();
    enhanceRecordAndNarrativePages();
    makeWideContentTablesScrollable();
    enhanceHomePage();
    integrateHeroSlideshow();
    enhanceEditingExperience();
    enhanceMessagesAndNewsBlocks();
    enhanceUtilityPages();
    enhanceLegacySearchAndReportForms();
    widenAutocompleteSearchFields(document);
    replaceDefaultSilhouettes();
    enhanceFamilyPopovers();
  }


  function pageHeadingText(main) {
    const headingNode = main ? main.querySelector('h1, .wt-page-title, .page-title, header h1') : null;
    return normalise(headingNode ? headingNode.textContent : document.title);
  }

  function enhanceLegacySearchAndReportForms() {
    const main = document.querySelector('main, #content, #main, #main-content, #page');

    if (!main) {
      return;
    }

    if (main.querySelector('[data-potts-homepage]')) {
      return;
    }

    const headingText = pageHeadingText(main);
    const pathText = normalise(window.location.pathname + ' ' + window.location.search);

    const generalSearchPage = /^(?:general search|search)$/.test(headingText) ||
      main.querySelector('input[name="search_individuals"], input[name="search_families"], input[name="search_sources"], input[name="search_repositories"], input[name="search_notes"]');

    const advancedSearchPage = /^advanced search$/.test(headingText) || pathText.includes('advanced-search');
    const branchesPage = /^branches$/.test(headingText) || pathText.includes('branches');

    main.querySelectorAll('form').forEach(function (form) {
      if (!(form instanceof HTMLElement)) {
        return;
      }

      const hasLegacyCells = Boolean(form.querySelector('.descriptionbox, .optionbox, .wt-page-options-label, .wt-page-options-value'));
      const hasPersonSelector = Boolean(form.querySelector(
        '.select2-container, .twitter-typeahead, .ts-wrapper, input[aria-autocomplete="list"], input[role="combobox"], input.autocomplete'
      ));
      const hasSearchCheckBoxes = Boolean(form.querySelector('input[name="search_individuals"], input[name="search_families"]'));
      const hasReportControls = Boolean(form.querySelector('input[type="number"], input[type="radio"], select'));

      if (generalSearchPage && hasSearchCheckBoxes) {
        form.classList.add('potts-general-search-form');
      }

      if (advancedSearchPage) {
        form.classList.add('potts-advanced-search-form');
      }

      if (branchesPage) {
        form.classList.add('potts-branches-form');
      }

      if (!generalSearchPage && !advancedSearchPage && !branchesPage && (hasLegacyCells || hasPersonSelector || hasReportControls)) {
        if (document.body.classList.contains('potts-chart-page')) {
          form.classList.add('potts-chart-options-form');
        } else if (document.body.classList.contains('potts-report-page')) {
          form.classList.add('potts-report-options-form');
        } else {
          // Many webtrees report option pages (for example Births/Lifespans)
          // use the legacy descriptionbox/optionbox table markup but do not
          // expose a reliable body class.  Classify them conservatively by
          // their old table cells and submit control so CSS can fix them
          // without affecting normal individual/family detail tables.
          const submitControl = form.querySelector('button[type="submit"], input[type="submit"]');
          const legacyCellCount = form.querySelectorAll('.descriptionbox, .optionbox, .wt-page-options-label, .wt-page-options-value').length;
          if (submitControl && legacyCellCount >= 4) {
            form.classList.add('potts-report-options-form');
          }
        }
      }

      const legacyRows = form.querySelectorAll('tr');
      legacyRows.forEach(function (row) {
        if (!(row instanceof HTMLElement)) {
          return;
        }

        const cells = Array.from(row.children).filter(function (cell) {
          return cell instanceof HTMLElement && cell.matches('td, th');
        });

        if (cells.length < 2) {
          return;
        }

        const label = cells.find(function (cell) {
          return cell.matches('.descriptionbox, .wt-page-options-label, th');
        }) || cells[0];
        const value = cells.find(function (cell) {
          return cell !== label && cell.matches('.optionbox, .value, .wt-page-options-value, td');
        }) || cells[1];

        if (!label || !value) {
          return;
        }

        row.classList.add('potts-legacy-form-row');
        label.classList.add('potts-legacy-form-label');
        value.classList.add('potts-legacy-form-value');

        const labelText = normalise(label.textContent || '');
        if (labelText.length > 13 || /(?:phonetic|birthplace|place of|date of|descendant generations|generations|show sources|show notes|show photos|individual|surname)/.test(labelText)) {
          label.classList.add('potts-legacy-form-label-wide');
        }

        const textInputs = Array.from(value.querySelectorAll('input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="url"], textarea'));
        const numberInputs = Array.from(value.querySelectorAll('input[type="number"], input[name*="generation" i], input[id*="generation" i], input[name*="year" i], input[id*="year" i]'));
        const choiceInputs = Array.from(value.querySelectorAll('input[type="checkbox"], input[type="radio"]'));
        const selectors = Array.from(value.querySelectorAll('.select2-container, .twitter-typeahead, .ts-wrapper, .choices, .input-group, input[aria-autocomplete="list"], input[role="combobox"], input.autocomplete'));

        if (textInputs.length > 0 || selectors.length > 0) {
          row.classList.add('potts-legacy-wide-field-row');
        }

        if (selectors.length > 0) {
          row.classList.add('potts-legacy-autocomplete-row');
        }

        if (numberInputs.length > 0 && textInputs.length <= numberInputs.length) {
          row.classList.add('potts-legacy-compact-number-row');
        }

        if (choiceInputs.length > 0) {
          row.classList.add('potts-legacy-choice-row');
        }

        if (form.classList.contains('potts-general-search-form') && textInputs.length > 0 && choiceInputs.length === 0) {
          row.classList.add('potts-general-search-query-row');
        }

        if (form.classList.contains('potts-general-search-form')) {
          const likelyQueryInput = value.querySelector('input[name="query"], input[name="search"], input[type="search"], input[type="text"], input:not([type])');
          if (likelyQueryInput && choiceInputs.length === 0) {
            row.classList.add('potts-general-search-query-row');
            row.classList.add('potts-legacy-wide-field-row');
          }
        }
      });
    });
  }

  function widenAutocompleteSearchFields(root) {
    const scope = root && root.querySelectorAll ? root : document;
    const fields = scope.querySelectorAll(
      '.select2-search__field, textarea.select2-search__field, input.select2-search__field, ' +
      '.select2-input, .select2-search-field input, .select2-search input, ' +
      '.select2-container input[type="text"], .select2-container input[type="search"], ' +
      '.select2-dropdown input[type="text"], .select2-dropdown input[type="search"], ' +
      '.ts-control input, .ts-dropdown input, .tt-input, .tt-hint, .ui-autocomplete-input, ' +
      'input[aria-autocomplete="list"], input[role="combobox"], input.autocomplete'
    );

    fields.forEach(function (field) {
      if (!(field instanceof HTMLElement)) {
        return;
      }

      const inHeader = Boolean(field.closest('header, .wt-header-wrapper, .navbar, .potts-site-shell'));
      if (inHeader) {
        return;
      }

      field.classList.add('potts-modern-wide-autocomplete-field');
      field.style.setProperty('box-sizing', 'border-box', 'important');
      field.style.setProperty('text-align', 'left', 'important');

      // The webtrees edit form already lays out Tom Select within an input group.
      // Generic search-page inline minimum widths would force its dropdown beyond the viewport.
      if (field.closest('form.wt-page-content.potts-edit-form .ts-wrapper')) {
        field.style.removeProperty('width');
        field.style.removeProperty('min-width');
        field.style.removeProperty('max-width');
        return;
      }

      const cell = field.closest('td.optionbox, td.value, .wt-page-options-value, .potts-legacy-form-value');
      const container = field.closest('.select2-container, .select2-drop, .select2-dropdown, .ts-wrapper, .twitter-typeahead, .input-group') || cell || field.parentElement;
      const reference = cell || container;
      const referenceWidth = reference && reference.getBoundingClientRect ? reference.getBoundingClientRect().width : 0;
      const viewportWidth = Math.max(280, window.innerWidth || document.documentElement.clientWidth || 960);
      const wanted = Math.max(280, Math.min(referenceWidth ? referenceWidth - 12 : 640, viewportWidth - 48));

      field.style.setProperty('width', wanted + 'px', 'important');
      field.style.setProperty('min-width', Math.min(wanted, viewportWidth - 48) + 'px', 'important');
      field.style.setProperty('max-width', '100%', 'important');
    });

    const containers = scope.querySelectorAll(
      '.select2-container, .select2-dropdown, .select2-container--open, .select2-drop, .select2-drop-active, .twitter-typeahead, .tt-menu, .ui-autocomplete, .ts-wrapper, .ts-dropdown'
    );

    containers.forEach(function (container) {
      if (!(container instanceof HTMLElement) || container.closest('header, .wt-header-wrapper, .navbar, .potts-site-shell')) {
        return;
      }

      container.classList.add('potts-modern-wide-autocomplete');
      container.style.setProperty('text-align', 'left', 'important');
      if (container.matches('.ts-dropdown') && container.closest('form.wt-page-content.potts-edit-form')) {
        container.style.removeProperty('min-width');
        container.style.removeProperty('max-width');
        return;
      }
      container.style.setProperty('max-width', 'calc(100vw - 2rem)', 'important');

      if (container.matches('.select2-dropdown, .select2-container--open, .select2-drop, .select2-drop-active, .tt-menu, .ui-autocomplete, .ts-dropdown')) {
        container.style.setProperty('min-width', 'min(30rem, calc(100vw - 2rem))', 'important');
      }
    });
  }

  function scheduleEnhancements() {
    if (refreshPending) {
      return;
    }

    refreshPending = true;
    window.requestAnimationFrame(runEnhancements);
  }

  function start() {
    let factsLimiterPoll = 0;

    if (isMobileIndividualPage()) {
      document.body.classList.add('potts-mobile-fact-limit');
      factsLimiterPoll = window.setInterval(function () {
        if (installMobileFactsLimiter()) {
          window.clearInterval(factsLimiterPoll);
        }
      }, 1000);
      window.setTimeout(function () {
        window.clearInterval(factsLimiterPoll);
      }, 120000);
    }

    runEnhancements();
    watchForMobileIndividualLayout();

    if (isMobileIndividualPage()) {
      [100, 300, 800, 1600, 3000, 6000].forEach(function (delay) {
        window.setTimeout(positionMobileIndividualSidebar, delay);
      });
    }

    // The individual portrait can be added by webtrees/AJAX slightly after the
    // first theme pass, so retry the silhouette replacement a few times.
    [50, 250, 750, 1500].forEach(function (delay) {
      window.setTimeout(replaceDefaultSilhouettes, delay);
    });

    // The Family navigator creates its floating popover only after the arrow
    // is clicked. Follow the clicked trigger to the generated popover using
    // aria-describedby/aria-controls, then apply the opaque theme styles.
    document.addEventListener('click', function (event) {
      const target = event.target instanceof Element ? event.target : null;
      const trigger = target ? target.closest(
        '.wt-family-navigator-label [data-bs-toggle], ' +
        '.wt-family-navigator-label a, .wt-family-navigator-label button, ' +
        '.potts-family-role-cell [data-bs-toggle], ' +
        '.potts-family-role-cell a, .potts-family-role-cell button'
      ) : null;

      if (!trigger) {
        return;
      }

      [0, 30, 100, 220].forEach(function (delay) {
        window.setTimeout(function () {
          markPopupForFamilyTrigger(trigger);
          enhanceFamilyPopovers();
        }, delay);
      });
    });

    document.addEventListener('shown.bs.popover', function (event) {
      const trigger = event.target instanceof Element ? event.target : null;
      markPopupForFamilyTrigger(trigger);
      enhanceFamilyPopovers();
    });

    // On individual pages, respond to newly inserted AJAX tab payloads rather than
    // doing expensive full-page scans during every accordion animation. Preserve
    // the prior refresh events on other page types.
    if (isIndividualPage()) {
      const tabPanes = document.querySelectorAll('#individual-tabs > .tab-content > .tab-pane');
      const pendingPanes = new Set();
      let paneRefreshPending = false;
      if (tabPanes.length) {
        const observer = new MutationObserver(function (mutations) {
          mutations.forEach(function (mutation) {
            if (mutation.target.querySelector(':scope > .potts-tab-load-status')) return;
            if (Array.from(mutation.addedNodes).some(node => node instanceof Element && !node.matches('.wt-icon-spinner'))) {
              pendingPanes.add(mutation.target);
            }
          });
          if (!pendingPanes.size || paneRefreshPending) return;
          paneRefreshPending = true;
          window.requestAnimationFrame(function () {
            paneRefreshPending = false;
            const panes = Array.from(pendingPanes);
            pendingPanes.clear();
            const factsRoot = getFactsRoot();
            if (factsRoot && panes.some(pane => pane.contains(factsRoot))) {
              cleanIncorrectFactEnhancements();
              enhanceIndividualFacts();
            }
            panes.forEach(function (pane) {
              replaceDefaultSilhouettes(pane);
              enhanceRelationshipLinks(pane);
            });
          });
        });
        tabPanes.forEach(pane => observer.observe(pane, {childList: true}));
      }
    } else {
      document.addEventListener('click', function (event) {
        const target = event.target instanceof Element ? event.target : null;
        if (target && target.closest('[data-bs-toggle="tab"], [role="tab"], .nav-tabs a, .wt-tabs a, [data-bs-toggle="collapse"], .accordion-button')) {
          [80, 350].forEach(function (delay) { window.setTimeout(scheduleEnhancements, delay); });
        }
      });
      document.addEventListener('shown.bs.tab', scheduleEnhancements, true);
      document.addEventListener('shown.bs.collapse', scheduleEnhancements, true);
    }

    document.addEventListener('shown.bs.modal', scheduleEnhancements, true);

    document.addEventListener('change', function (event) {
      const target = event.target instanceof Element ? event.target : null;
      if (target && target.matches('input[type=\"checkbox\"]') && isInsideFactsRoot(target)) {
        synchroniseHistoricalFactVisibility();
      }
    }, true);



    document.addEventListener('input', function (event) {
      const target = event.target instanceof Element ? event.target : null;
      if (target && target.matches('.select2-search__field, .select2-input, .tt-input, .ui-autocomplete-input, input[aria-autocomplete="list"], input[role="combobox"], input.autocomplete')) {
        widenAutocompleteSearchFields(document);
      }
    }, true);

    document.addEventListener('focusin', function (event) {
      const target = event.target instanceof Element ? event.target : null;
      if (target && target.matches('.select2-search__field, .select2-input, .tt-input, .ui-autocomplete-input, input[aria-autocomplete="list"], input[role="combobox"], input.autocomplete')) {
        [0, 40, 160].forEach(function (delay) {
          window.setTimeout(function () {
            widenAutocompleteSearchFields(document);
          }, delay);
        });
      }
    }, true);

    const individualMobileQuery = window.matchMedia('(max-width: 767.98px)');
    if (typeof individualMobileQuery.addEventListener === 'function') {
      individualMobileQuery.addEventListener('change', scheduleEnhancements);
    } else if (typeof individualMobileQuery.addListener === 'function') {
      individualMobileQuery.addListener(scheduleEnhancements);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();

/* Potts Modern 1.2.0 navigation and accessibility polish test 5. */
(function () {
  'use strict';

  function initialisePottsNavigationPolish() {
    const body = document.body;
    if (!body || !body.classList.contains('potts-modern')) {
      return;
    }

    /* Remember collapsed homepage blocks in this browser. webtrees already
       performs the actual collapse; the theme only preserves the visitor's
       presentation preference between page loads. */
    if (body.classList.contains('potts-home-page')) {
      const storagePrefix = 'potts-modern:block:' + window.location.pathname + ':';
      const collapseElements = Array.from(document.querySelectorAll(
        '.wt-block .collapse[id], .wt-side-block .collapse[id], .wt-main-blocks .collapse[id], .wt-side-blocks .collapse[id]'
      ));

      collapseElements.forEach(function (collapse) {
        const id = collapse.id;
        if (!id) {
          return;
        }

        const key = storagePrefix + id;
        try {
          const saved = window.localStorage.getItem(key);
          if (saved === 'hidden') {
            collapse.classList.remove('show');
            document.querySelectorAll('[data-bs-target="#' + CSS.escape(id) + '"], [href="#' + CSS.escape(id) + '"]').forEach(function (trigger) {
              trigger.classList.add('collapsed');
              trigger.setAttribute('aria-expanded', 'false');
            });
          } else if (saved === 'shown') {
            collapse.classList.add('show');
            document.querySelectorAll('[data-bs-target="#' + CSS.escape(id) + '"], [href="#' + CSS.escape(id) + '"]').forEach(function (trigger) {
              trigger.classList.remove('collapsed');
              trigger.setAttribute('aria-expanded', 'true');
            });
          }
        } catch (error) {
          /* Storage can be unavailable in private browsing. */
        }

        collapse.addEventListener('shown.bs.collapse', function () {
          try { window.localStorage.setItem(key, 'shown'); } catch (error) {}
        });
        collapse.addEventListener('hidden.bs.collapse', function () {
          try { window.localStorage.setItem(key, 'hidden'); } catch (error) {}
        });
      });
    }

    /* A small back-to-top control is useful on long family-history homepages
       and report pages, while staying out of the way near the top. */
    if (!document.querySelector('.potts-back-to-top')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'potts-back-to-top';
      button.setAttribute('aria-label', 'Back to top');
      button.setAttribute('title', 'Back to top');
      button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg>';
      document.body.appendChild(button);

      const updateVisibility = function () {
        button.classList.toggle('is-visible', window.scrollY > Math.max(520, window.innerHeight * .75));
      };

      button.addEventListener('click', function () {
        const reduced = body.classList.contains('potts-reduced-motion') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      });

      window.addEventListener('scroll', updateVisibility, { passive: true });
      updateVisibility();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialisePottsNavigationPolish, { once: true });
  } else {
    initialisePottsNavigationPolish();
  }
})();

/* Potts Modern 1.3.0 life-story event foundation. */
(function () {
  'use strict';

  var definitions = [
    { kind: 'birth', tier: 'major', words: ['birth'] },
    { kind: 'baptism', tier: 'major', words: ['baptism', 'christening'] },
    { kind: 'marriage', tier: 'major', words: ['marriage', 'married', 'civil partnership'] },
    { kind: 'migration', tier: 'major', words: ['immigration', 'emigration', 'arrival', 'departure', 'naturalisation', 'naturalization', 'citizenship'] },
    { kind: 'military', tier: 'major', words: ['military', 'service', 'enlistment', 'discharge', 'medal'] },
    { kind: 'will', tier: 'major', words: ['will', 'probate', 'administration'] },
    { kind: 'death', tier: 'major', words: ['death'] },
    { kind: 'burial', tier: 'major', words: ['burial', 'cremation'] },
    { kind: 'occupation', tier: 'standard', words: ['occupation', 'employment', 'economic'] },
    { kind: 'education', tier: 'standard', words: ['education', 'school', 'graduation'] },
    { kind: 'residence', tier: 'standard', words: ['residence', 'address', 'census'] },
    { kind: 'property', tier: 'standard', words: ['property', 'land', 'real estate'] },
    { kind: 'religion', tier: 'standard', words: ['religion', 'faith', 'confirmation', 'ordination'] },
    { kind: 'public', tier: 'standard', words: ['councillor', 'council', 'public office', 'judicial', 'court case'] },
    { kind: 'event', tier: 'minor', words: ['event', 'associate', 'member', 'award'] }
  ];

  function normalise(text) {
    return (text || '').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function classifyPottsLifeEvents() {
    var rows = document.querySelectorAll('main .wt-tab-facts .potts-top-level-fact-row');
    rows.forEach(function (row, index) {
      var title = row.querySelector('.potts-event-title-text, .potts-fact-title, .wt-fact-label, th');
      var text = normalise(title ? title.textContent : '');
      var match = definitions.find(function (definition) {
        return definition.words.some(function (word) { return text.indexOf(word) !== -1; });
      }) || { kind: 'event', tier: 'minor' };

      row.classList.add('potts-life-event', 'potts-event-' + match.kind, 'potts-event-tier-' + match.tier);
      row.dataset.pottsEventKind = match.kind;
      row.dataset.pottsEventTier = match.tier;
      row.style.setProperty('--potts-event-index', index);

      var summary = row.querySelector('.potts-fact-summary-cell, th');
      if (summary && !summary.querySelector(':scope > .potts-life-event-marker')) {
        var marker = document.createElement('span');
        marker.className = 'potts-life-event-marker';
        marker.setAttribute('aria-hidden', 'true');
        summary.prepend(marker);
      }
    });
  }

  function schedule() {
    classifyPottsLifeEvents();
    window.setTimeout(classifyPottsLifeEvents, 350);
    window.setTimeout(classifyPottsLifeEvents, 1200);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', schedule, { once: true });
  } else {
    schedule();
  }
}());

/* Potts Modern 1.3.0 alpha 4 — promote webtrees AJAX modals above backdrops. */
(function () {
  'use strict';

  var modalSelector = '#wt-ajax-modal, .wt-ajax-modal, .modal.show';
  var refreshQueued = false;

  function isModal(element) {
    return element instanceof Element && element.matches('.modal, #wt-ajax-modal, .wt-ajax-modal');
  }

  function shouldPromote(modal) {
    if (!isModal(modal)) {
      return false;
    }

    if (modal.matches('#wt-ajax-modal, .wt-ajax-modal')) {
      return true;
    }

    return Boolean(modal.closest(
      'main, #content, #main, #main-content, #page, .wt-page, .wt-page-content, ' +
      '.wt-block, .wt-side-block, .potts-homepage, .potts-home-blocks, .potts-home-columns'
    ));
  }

  function promoteModal(modal) {
    if (!shouldPromote(modal)) {
      return;
    }

    if (modal.parentElement !== document.body) {
      document.body.appendChild(modal);
    }

    modal.classList.add('potts-promoted-modal');
    modal.style.setProperty('position', 'fixed', 'important');
    modal.style.setProperty('z-index', '20050', 'important');
    modal.style.setProperty('opacity', '1', 'important');
    modal.style.setProperty('filter', 'none', 'important');
    modal.style.setProperty('isolation', 'isolate', 'important');
  }

  function promoteAvailableModals(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var modals = [];

    if (isModal(root)) {
      modals.push(root);
    }

    scope.querySelectorAll(modalSelector).forEach(function (modal) {
      if (!modals.includes(modal)) {
        modals.push(modal);
      }
    });

    modals.forEach(promoteModal);

    document.querySelectorAll('body > .modal-backdrop').forEach(function (backdrop) {
      backdrop.style.setProperty('z-index', '20040', 'important');
    });
  }

  function queuePromotion(root) {
    if (refreshQueued) {
      return;
    }

    refreshQueued = true;
    window.requestAnimationFrame(function () {
      refreshQueued = false;
      promoteAvailableModals(root || document);
    });
  }

  document.addEventListener('show.bs.modal', function (event) {
    promoteModal(event.target);
    queuePromotion(document);
  }, true);

  document.addEventListener('shown.bs.modal', function (event) {
    promoteModal(event.target);
    queuePromotion(document);
  }, true);

  document.addEventListener('click', function (event) {
    var target = event.target instanceof Element ? event.target : null;
    if (!target || !target.closest(
      '[data-bs-toggle="modal"], [data-bs-target*="modal"], ' +
      '[data-wt-ajax], [data-wt-href], [data-wt-post], ' +
      'a[href*="favorite" i], a[href*="favourite" i], ' +
      'button[title*="favorite" i], button[title*="favourite" i]'
    )) {
      return;
    }

    [0, 30, 100, 250].forEach(function (delay) {
      window.setTimeout(function () {
        promoteAvailableModals(document);
      }, delay);
    });
  }, true);

  var observer = new MutationObserver(function (mutations) {
    var foundModalLayer = mutations.some(function (mutation) {
      return Array.from(mutation.addedNodes).some(function (node) {
        return node instanceof Element && (
          isModal(node) ||
          node.matches('.modal-backdrop') ||
          Boolean(node.querySelector('.modal, #wt-ajax-modal, .wt-ajax-modal, .modal-backdrop'))
        );
      });
    });

    if (foundModalLayer) {
      queuePromotion(document);
    }
  });

  function startModalStackingRepair() {
    promoteAvailableModals(document);
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startModalStackingRepair, { once: true });
  } else {
    startModalStackingRepair();
  }
}());

/* Potts Modern 1.4.0 alpha 2 — suppress empty privacy-filtered source cards. */
(function () {
  'use strict';

  var sourceSelector = 'main .wt-fact-sources';
  var refreshQueued = false;

  function sourceWrappers(root) {
    var wrappers = [];
    var scope = root && root.querySelectorAll ? root : document;

    if (root instanceof Element && root.matches(sourceSelector)) {
      wrappers.push(root);
    }

    scope.querySelectorAll(sourceSelector).forEach(function (wrapper) {
      if (!wrappers.includes(wrapper)) {
        wrappers.push(wrapper);
      }
    });

    return wrappers;
  }

  function hasMeaningfulSourceContent(wrapper) {
    if (wrapper.querySelector('a, button, img, svg, input, select, textarea, table, dl, ul, ol')) {
      return true;
    }

    return (wrapper.textContent || '').replace(/\u00a0/g, ' ').trim() !== '';
  }

  function refreshEmptySourceCards(root) {
    sourceWrappers(root).forEach(function (wrapper) {
      var empty = !hasMeaningfulSourceContent(wrapper);
      wrapper.classList.toggle('potts-empty-source-citation', empty);

      if (empty) {
        wrapper.setAttribute('aria-hidden', 'true');
      } else if (wrapper.getAttribute('aria-hidden') === 'true') {
        wrapper.removeAttribute('aria-hidden');
      }
    });
  }

  function queueRefresh(root) {
    if (refreshQueued) {
      return;
    }

    refreshQueued = true;
    window.requestAnimationFrame(function () {
      refreshQueued = false;
      refreshEmptySourceCards(root || document);
    });
  }

  var observer = new MutationObserver(function (mutations) {
    var needsRefresh = mutations.some(function (mutation) {
      return mutation.type === 'childList' && (
        mutation.target instanceof Element &&
        (mutation.target.matches(sourceSelector) || Boolean(mutation.target.closest(sourceSelector)))
      ) || Array.from(mutation.addedNodes).some(function (node) {
        return node instanceof Element && (
          node.matches(sourceSelector) || Boolean(node.querySelector(sourceSelector))
        );
      });
    });

    if (needsRefresh) {
      queueRefresh(document);
    }
  });

  function startEmptySourceRepair() {
    refreshEmptySourceCards(document);
    observer.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startEmptySourceRepair, { once: true });
  } else {
    startEmptySourceRepair();
  }
}());

