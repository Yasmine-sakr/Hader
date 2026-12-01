(function () {
  const loadingEl = document.getElementById('event-loading');
  const errorEl = document.getElementById('event-error');
  const errorMsgEl = document.getElementById('event-error-message');
  const contentEl = document.getElementById('event-content');

  if (!contentEl) return;

  const titleEl = document.getElementById('event-title');
  const badgesEl = document.getElementById('event-badges');
  const dateEl = document.getElementById('event-date');
  const locationEl = document.getElementById('event-location');
  const capacityEl = document.getElementById('event-capacity');
  const seatsEl = document.getElementById('event-seats');
  const descriptionEl = document.getElementById('event-description');

  const statusNoteEl = document.getElementById('registration-status-note');
  const formEl = document.getElementById('registration-form');
  const submitBtn = document.getElementById('register-submit-btn');

  const params = new URLSearchParams(window.location.search);
  const eventId = params.get('id');

  function setFormEnabled(enabled, reasonText = '') {
    const inputs = formEl.querySelectorAll('input, button');
    inputs.forEach((el) => {
      el.disabled = !enabled;
    });

    if (!enabled && reasonText) {
      window.Hader.showAlert(statusNoteEl, reasonText, 'warning');
      submitBtn.textContent = 'التسجيل غير متاح';
    } else {
      window.Hader.hideAlert(statusNoteEl);
      submitBtn.textContent = 'تأكيد التسجيل';
    }
  }

  function renderEvent(event) {
    document.title = `${event.title} — حاضر`;
    titleEl.textContent = event.title;
    dateEl.textContent = window.Hader.formatDate(event.date);
    locationEl.textContent = event.location;
    capacityEl.textContent = `${event.capacity} مقعد`;
    seatsEl.textContent = `${event.availableSeats} مقعد متاح`;
    descriptionEl.textContent = event.description;

    const badges = [];
    if (event.isPast) {
      badges.push('<span class="badge badge-neutral">فعالية منتهية</span>');
    } else if (event.availableSeats <= 0) {
      badges.push('<span class="badge badge-danger">اكتملت السعة</span>');
    } else {
      badges.push(`<span class="badge badge-success">متاح ${window.Hader.escapeHtml(event.availableSeats)} مقعد</span>`);
    }
    badgesEl.innerHTML = badges.join('');

    if (event.isPast) {
      setFormEnabled(false, 'عذرًا، انتهى تاريخ هذه الفعالية ولم يعد التسجيل متاحًا.');
    } else if (event.availableSeats <= 0) {
      setFormEnabled(false, 'عذرًا، اكتملت جميع المقاعد المتاحة لهذه الفعالية.');
    } else {
      setFormEnabled(true);
    }
  }

  async function loadEventDetails() {
    if (!eventId) {
      loadingEl.classList.add('hidden');
      errorMsgEl.textContent = 'لم يتم تحديد معرّف الفعالية في الرابط.';
      errorEl.classList.remove('hidden');
      return;
    }

    try {
      const result = await window.Hader.apiRequest(
        `/api/events/${encodeURIComponent(eventId)}`,
        { method: 'GET' }
      );
      loadingEl.classList.add('hidden');
      renderEvent(result.data);
      contentEl.classList.remove('hidden');
    } catch (error) {
      loadingEl.classList.add('hidden');
      errorMsgEl.textContent = error.message || 'تعذر تحميل تفاصيل الفعالية';
      errorEl.classList.remove('hidden');
    }
  }

  window.HaderEventPage = {
    eventId,
    reload: loadEventDetails
  };

  loadEventDetails();
})();
