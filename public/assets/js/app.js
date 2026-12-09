'use strict';
(function () {
  // ---- Mobile menu ----
  const toggle = document.getElementById('navToggle');
  const nav = document.getElementById('mainNav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  // ---- Confirm dangerous actions (forms with data-confirm) ----
  document.addEventListener('submit', function (e) {
    const msg = e.target.dataset ? e.target.dataset.confirm : null;
    if (msg && !window.confirm(msg)) {
      e.preventDefault();
    }
  });

  // ---- Client-side validation (fast feedback only; the server is authoritative) ----
  document.querySelectorAll('form[data-validate]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      const pw = form.elements['password'];
      const cf = form.elements['password_confirm'];
      if (pw && cf) {
        cf.setCustomValidity(pw.value !== cf.value ? 'Passwords do not match.' : '');
      }
      const today = new Date().toISOString().slice(0, 10);
      form.querySelectorAll('input[data-no-future]').forEach(function (input) {
        input.setCustomValidity(input.value > today ? 'Date cannot be in the future.' : '');
      });
      if (!form.checkValidity()) {
        e.preventDefault();
        form.reportValidity();
      }
    });
  });

  // ---- Prescription form: add / remove medicine rows (DOM manipulation) ----
  const list = document.getElementById('items');
  if (list) {
    let next = parseInt(list.dataset.next, 10) || list.children.length;

    const field = function (labelText, name, type, attrs) {
      const label = document.createElement('label');
      label.appendChild(document.createTextNode(labelText));
      const input = document.createElement('input');
      input.type = type;
      input.name = name;
      input.required = true;
      Object.keys(attrs).forEach(function (k) { input.setAttribute(k, attrs[k]); });
      label.appendChild(input);
      return label;
    };

    document.getElementById('add-item').addEventListener('click', function () {
      const i = next++;
      const row = document.createElement('div');
      row.className = 'item-row';
      row.appendChild(field('Medicine', 'items[' + i + '][medicine_name]', 'text', { minlength: 2, maxlength: 100 }));
      row.appendChild(field('Dosage', 'items[' + i + '][dosage]', 'text', { maxlength: 100, placeholder: 'e.g. 500mg, 3x daily' }));
      row.appendChild(field('Quantity', 'items[' + i + '][quantity]', 'number', { min: 1, max: 1000 }));
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-small btn-danger remove-item';
      btn.setAttribute('aria-label', 'Remove medicine');
      btn.textContent = '\u00d7';
      row.appendChild(btn);
      list.appendChild(row);
      row.querySelector('input').focus();
    });

    list.addEventListener('click', function (e) {
      const btn = e.target.closest('.remove-item');
      if (btn && list.querySelectorAll('.item-row').length > 1) {
        btn.closest('.item-row').remove();
      }
    });
  }

  // ---- Live search: debounce + AbortController + JSON API ----
  const form = document.getElementById('rx-filter');
  if (form) {
    const api = form.dataset.api;
    const input = form.elements['q'];
    const statusSelect = form.elements['status'];
    const body = document.getElementById('rx-body');
    const line = document.getElementById('rx-status');
    let timer = null;
    let controller = null;

    const setStatus = function (text, isError) {
      line.textContent = text;
      line.classList.toggle('is-error', Boolean(isError));
    };

    const cell = function (tr, text) {
      const td = document.createElement('td');
      td.textContent = text; // textContent = safe against XSS
      tr.appendChild(td);
      return td;
    };

    const render = function (rows) {
      body.replaceChildren();
      if (!rows.length) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 7;
        td.className = 'empty';
        td.textContent = 'No prescriptions match your search.';
        tr.appendChild(td);
        body.appendChild(tr);
        return;
      }
      rows.forEach(function (r) {
        const tr = document.createElement('tr');
        cell(tr, String(r.prescription_id));
        cell(tr, r.issued_date);
        cell(tr, r.patient_name);
        cell(tr, r.doctor_name);
        cell(tr, String(r.item_count));
        const st = cell(tr, '');
        const badge = document.createElement('span');
        badge.className = 'badge' + (/^[a-z]+$/.test(r.status) ? ' badge-' + r.status : '');
        badge.textContent = r.status.charAt(0).toUpperCase() + r.status.slice(1);
        st.appendChild(badge);
        const act = document.createElement('td');
        const a = document.createElement('a');
        a.className = 'btn btn-small btn-light';
        a.href = 'index.php?route=prescription&id=' + encodeURIComponent(r.prescription_id);
        a.textContent = 'View';
        act.appendChild(a);
        tr.appendChild(act);
        body.appendChild(tr);
      });
    };

    const run = async function () {
      if (controller) { controller.abort(); }
      controller = new AbortController();
      const params = new URLSearchParams({ search: input.value.trim(), status: statusSelect.value });
      setStatus('Loading\u2026', false);
      try {
        const res = await fetch(api + '&' + params.toString(), {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        let json;
        try {
          json = await res.json();
        } catch (err) {
          throw new Error('The server sent an invalid response.');
        }
        if (!res.ok) { throw new Error(json.message || 'Request failed.'); }
        render(json.data);
        setStatus(json.meta.count + ' prescription(s) found', false);
      } catch (err) {
        if (err.name === 'AbortError') { return; } // superseded by a newer request
        setStatus(err.message || 'Network error. Please try again.', true);
      }
    };

    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(run, 300);
    });
    statusSelect.addEventListener('change', run);
  }
})();
