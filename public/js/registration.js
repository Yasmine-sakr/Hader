(function () {
  const REGISTRATION_STORAGE_KEY = 'hader_last_registration';

  // Event registration form handler on event.html
  const regForm = document.getElementById('registration-form');
  if (regForm) {
    const formAlertEl = document.getElementById('form-alert');
    const submitBtn = document.getElementById('register-submit-btn');

    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      window.Hader.hideAlert(formAlertEl);

      const eventId = window.HaderEventPage && window.HaderEventPage.eventId;
      if (!eventId) {
        window.Hader.showAlert(formAlertEl, 'معرّف الفعالية غير صالح');
        return;
      }

      const name = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const phone = document.getElementById('reg-phone').value.trim();

      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'جاري إرسال التسجيل...';

      try {
        const result = await window.Hader.apiRequest(
          `/api/events/${encodeURIComponent(eventId)}/registrations`,
          {
            method: 'POST',
            body: JSON.stringify({ name, email, phone })
          }
        );

        sessionStorage.setItem(REGISTRATION_STORAGE_KEY, JSON.stringify(result.data));
        window.location.href = '/confirmation.html';
      } catch (error) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
        window.Hader.showAlert(formAlertEl, error.message || 'تعذر إتمام التسجيل');
        if (error.status === 409 && window.HaderEventPage && window.HaderEventPage.reload) {
          await window.HaderEventPage.reload();
        }
      }
    });
  }

  // Confirmation page renderer on confirmation.html
  const confirmationCard = document.getElementById('confirmation-card');
  const confirmationEmpty = document.getElementById('confirmation-empty');

  if (confirmationCard && confirmationEmpty) {
    let data = null;
    try {
      const raw = sessionStorage.getItem(REGISTRATION_STORAGE_KEY);
      data = raw ? JSON.parse(raw) : null;
    } catch {
      data = null;
    }

    if (!data || !data.registration || !data.event) {
      confirmationEmpty.classList.remove('hidden');
      return;
    }

    const { registration, event } = data;
    document.getElementById('confirm-code').textContent = registration.code;
    document.getElementById('confirm-event-title').textContent = event.title;
    document.getElementById('confirm-event-date').textContent = window.Hader.formatDate(event.date);
    document.getElementById('confirm-event-location').textContent = event.location;
    document.getElementById('confirm-name').textContent = registration.name;
    document.getElementById('confirm-email').textContent = registration.email;
    document.getElementById('confirm-phone').textContent = registration.phone;

    const eventLink = document.getElementById('confirm-event-link');
    if (eventLink && event._id) {
      eventLink.href = `/event.html?id=${encodeURIComponent(event._id)}`;
    }

    const copyBtn = document.getElementById('copy-code-btn');
    const copyFeedback = document.getElementById('copy-feedback');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(registration.code);
          copyFeedback.classList.remove('hidden');
          setTimeout(() => copyFeedback.classList.add('hidden'), 2500);
        } catch {
          // Clipboard API unavailable in non-secure context; ignore gracefully
        }
      });
    }

    confirmationCard.classList.remove('hidden');
  }
})();
