/* Visitor-local appearance preference for the Potts Modern frontend. */
(function () {
  'use strict';
  const root = document.documentElement;
  // The webtrees administration layout does not have this attribute. Do not
  // change core administration screens or another theme.
  if (!root.hasAttribute('data-bs-theme') || window.__pottsAppearanceInitialised) return;
  window.__pottsAppearanceInitialised = true;
  const key = 'potts-modern:appearance:v1';
  const labels = window.PottsModernAppearanceLabels || {};
  const valid = value => ['light', 'dark', 'system'].includes(value);
  const media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let preference = 'light';
  try {
    const saved = window.localStorage.getItem(key);
    if (valid(saved)) preference = saved;
  } catch (_) {
    // Browser storage may be blocked. The current-page choice still works.
  }
  let select;
  let printing = false;

  function apply() {
    const scheme = preference === 'system' ? (media && media.matches ? 'dark' : 'light') : preference;
    root.setAttribute('data-bs-theme', printing ? 'light' : scheme);
    if (select) select.value = preference;
  }
  apply(); // execute in the head, before the body is rendered

  function installControl() {
    const menu = document.querySelector('.wt-user-menu');
    if (!menu || menu.querySelector('[data-potts-appearance-control]')) return;
    const item = document.createElement('li');
    item.className = 'nav-item potts-appearance-control';
    item.dataset.pottsAppearanceControl = 'true';
    const label = document.createElement('label');
    label.htmlFor = 'potts-appearance';
    label.textContent = labels.appearance || 'Appearance';
    select = document.createElement('select');
    select.id = 'potts-appearance';
    select.className = 'form-select form-select-sm potts-appearance-select';
    for (const [value, text] of [['light', labels.light || 'Light'], ['dark', labels.dark || 'Dark'], ['system', labels.system || 'System']]) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      select.append(option);
    }
    select.value = preference;
    select.addEventListener('change', function () {
      if (!valid(select.value)) return;
      preference = select.value;
      try { window.localStorage.setItem(key, preference); } catch (_) {}
      apply();
    });
    item.append(label, select);
    menu.append(item);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installControl, {once:true});
  else installControl();

  const onSystemChange = () => { if (preference === 'system') apply(); };
  if (media) {
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onSystemChange);
    else if (typeof media.addListener === 'function') media.addListener(onSystemChange);
  }
  window.addEventListener('storage', function (event) {
    if (event.key === key || event.key === null) {
      preference = valid(event.newValue) ? event.newValue : 'light';
      apply();
    }
  });
  window.addEventListener('beforeprint', () => { printing = true; apply(); });
  window.addEventListener('afterprint', () => { printing = false; apply(); });
})();
