/* Potts Modern individual page AJAX tabs. */
(function () {
    'use strict';

    const root = document.getElementById('individual-tabs');
    if (!root) return;

    const links = Array.from(root.querySelectorAll('.nav-link[data-bs-toggle="tab"]'));
    const states = new WeakMap();
    const shown = new WeakSet();
    const loading = root.dataset.pottsLoading || 'Loading…';
    const failed = root.dataset.pottsLoadFailed || 'Unable to load the content.';
    const retry = root.dataset.pottsRetry || 'Retry';

    function paneFor(link) {
        const pane = document.getElementById(link.hash.slice(1));
        return pane && pane.parentElement && pane.parentElement.matches('#individual-tabs > .tab-content') ? pane : null;
    }

    function status(pane, message, spinning, link) {
        const box = document.createElement('div');
        box.className = 'potts-tab-load-status d-flex flex-column align-items-center gap-3 p-4';
        box.setAttribute('role', 'status');
        if (spinning) {
            const spinner = document.createElement('span');
            spinner.className = 'spinner-border';
            spinner.setAttribute('aria-hidden', 'true');
            box.append(spinner);
        }
        const label = document.createElement('span');
        label.textContent = message;
        box.append(label);
        if (!spinning) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn btn-secondary';
            button.textContent = retry;
            button.addEventListener('click', function () { load(link); });
            box.append(button);
        }
        pane.replaceChildren(box);
    }

    function insertIfShown(link, pane, state) {
        if (state.status !== 'ready' || !shown.has(link) || !pane.classList.contains('active')) return;
        state.status = 'loaded';
        // Core and third-party tabs can include inline initialization scripts.
        // As in webtrees, insert the trusted same-origin AJAX response using jQuery.
        $(pane).html(state.html);
        delete state.html;
        pane.removeAttribute('aria-busy');
    }

    function load(link) {
        const pane = paneFor(link);
        if (!pane || !link.dataset.wtHref) return;
        const existing = states.get(pane);
        if (existing && existing.status !== 'error') {
            insertIfShown(link, pane, existing);
            return;
        }
        if (!existing && pane.childNodes.length && pane.textContent.trim() !== '' && !pane.matches('[data-potts-load-failed]')) return;
        if (!existing && pane.children.length && !pane.matches('[data-potts-load-failed]')) return;
        const state = { status: 'loading' };
        states.set(pane, state);
        pane.removeAttribute('data-potts-load-failed');
        pane.setAttribute('aria-busy', 'true');
        status(pane, loading, true, link);

        Promise.resolve().then(function () {
            const url = new URL(link.dataset.wtHref, window.location.href);
            if (url.origin !== window.location.origin || !/^https?:$/.test(url.protocol)) throw new Error('Invalid tab URL');
            return webtrees.httpGet(url.href);
        }).then(function (response) {
            if (!response.ok) throw new Error('Tab request failed');
            return response.text();
        }).then(function (html) {
            state.status = 'ready';
            state.html = html;
            insertIfShown(link, pane, state);
        }).catch(function () {
            state.status = 'error';
            pane.setAttribute('data-potts-load-failed', 'true');
            pane.removeAttribute('aria-busy');
            status(pane, failed, false, link);
        });
    }

    $(links).on('show.bs.tab', function () { load(this); });
    $(links).on('hide.bs.tab', function () { shown.delete(this); });
    $(links).on('shown.bs.tab', function () {
        shown.add(this);
        const pane = paneFor(this);
        const state = pane && states.get(pane);
        if (state) insertIfShown(this, pane, state);
        window.location.hash = 'tab-' + this.hash.slice(1);
    });

    // Resolve fragments by comparing actual links instead of constructing a selector
    // from arbitrary URL fragments. Bootstrap drives the same load path either way.
    const target = window.location.hash.replace(/^#tab-/, '#');
    const initial = links.find(function (link) { return link.hash === target; }) || links[0];
    if (!initial) return;
    if (initial.classList.contains('active')) {
        shown.add(initial);
        load(initial);
    } else {
        initial.click();
    }
})();
