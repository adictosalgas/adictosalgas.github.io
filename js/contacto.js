// =========================================================================
// SECCIÓN CONTACTO (WEB3FORMS + ANTI-SPAM) — UNES V2
// =========================================================================
(function () {
  const CONTACT_COOLDOWN_MS = 5 * 60 * 1000;
  const CONTACT_MAX_DAILY = 3;
  let contactOpenedAt = 0;

  function getContactRateState() {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const raw = JSON.parse(localStorage.getItem('unes_contact_rate') || '{}');
      if (raw.day !== today) return { day: today, count: 0, lastTs: 0 };
      return { day: today, count: Number(raw.count || 0), lastTs: Number(raw.lastTs || 0) };
    } catch {
      return { day: today, count: 0, lastTs: 0 };
    }
  }

  window.initContactoSection = function(params) {
    contactOpenedAt = Date.now();
    const form = document.getElementById('unes-contact-form');
    const topicSel = document.getElementById('cf-topic');
    const st = document.getElementById('cf-status');
    const btn = document.getElementById('cf-submit-btn');

    const presetTopic = params && params.get('motivo');
    if (topicSel && presetTopic && topicSel.querySelector(`option[value="${CSS.escape(presetTopic)}"]`)) {
      topicSel.value = presetTopic;
    }

    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nombre = (document.getElementById('cf-name')?.value || '').trim();
      const email = (document.getElementById('cf-email')?.value || '').trim();
      const motivo = (document.getElementById('cf-topic')?.value || 'Contacto').trim();
      const mensaje = (document.getElementById('cf-msg')?.value || '').trim();
      const botCheck = form.querySelector('input[name="botcheck"]')?.checked;

      if (botCheck) return;
      if (contactOpenedAt && (Date.now() - contactOpenedAt) < 3000) {
        if (st) {
          st.className = 'c-status err';
          st.textContent = 'Espera un par de segundos antes de enviar el mensaje.';
        }
        return;
      }

      const rate = getContactRateState();
      if (rate.count >= CONTACT_MAX_DAILY) {
        if (st) {
          st.className = 'c-status err';
          st.textContent = `Has alcanzado el límite diario de ${CONTACT_MAX_DAILY} mensajes. Vuelve a intentarlo mañana.`;
        }
        return;
      }

      const elapsed = Date.now() - rate.lastTs;
      if (rate.lastTs > 0 && elapsed < CONTACT_COOLDOWN_MS) {
        const waitMin = Math.ceil((CONTACT_COOLDOWN_MS - elapsed) / 60000);
        if (st) {
          st.className = 'c-status err';
          st.textContent = `Por seguridad, espera ${waitMin} minuto(s) antes de enviar otro mensaje.`;
        }
        return;
      }

      if (btn) { btn.disabled = true; btn.textContent = '⏳ Enviando...'; }
      if (st) { st.className = 'c-status'; st.textContent = ''; }

      try {
        const fd = new FormData();
        fd.append('access_key', UNES_CONFIG.WEB3FORMS_KEY);
        fd.append('botcheck', '');
        fd.append('from_name', 'UNES Adictos al Gas');
        fd.append('subject', `[UNES Adictos al Gas] ${motivo} — ${nombre}`);
        fd.append('name', nombre);
        fd.append('email', email);
        fd.append('replyto', email);
        fd.append('Motivo', motivo);
        fd.append('message', mensaje);

        const res = await fetch(UNES_CONFIG.WEB3FORMS_URL, { method: 'POST', body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
          throw new Error(data.message || `HTTP ${res.status}`);
        }
        try {
          localStorage.setItem('unes_contact_rate', JSON.stringify({
            day: rate.day,
            count: rate.count + 1,
            lastTs: Date.now()
          }));
        } catch {}
        if (st) {
          st.className = 'c-status ok';
          st.textContent = '✅ ¡Mensaje enviado correctamente! Te responderemos pronto a tu correo.';
        }
        form.reset();
      } catch (err) {
        if (st) {
          st.className = 'c-status err';
          st.textContent = `No se pudo enviar el mensaje en este momento (${err.message}). Inténtalo de nuevo en unos segundos.`;
        }
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '📨 Enviar Mensaje'; }
      }
    });
  };
})();
