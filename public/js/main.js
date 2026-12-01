(function () {
  const Hader = {
    escapeHtml(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    formatDate(dateInput) {
      const date = new Date(dateInput);
      if (Number.isNaN(date.getTime())) {
        return 'تاريخ غير محدد';
      }
      return new Intl.DateTimeFormat('ar-EG', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date);
    },

    formatShortDate(dateInput) {
      const date = new Date(dateInput);
      if (Number.isNaN(date.getTime())) {
        return '-';
      }
      return new Intl.DateTimeFormat('ar-EG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }).format(date);
    },

    async apiRequest(url, options = {}) {
      const config = {
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        },
        ...options
      };

      const response = await fetch(url, config);
      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const error = new Error(
          (payload && payload.message) || 'حدث خطأ أثناء تنفيذ الطلب'
        );
        error.status = response.status;
        error.payload = payload;
        throw error;
      }

      return payload;
    },

    showAlert(element, message, type = 'error') {
      if (!element) return;
      element.textContent = message;
      element.classList.remove('hidden', 'alert-error', 'alert-success', 'alert-warning');
      element.classList.add(`alert-${type}`);
    },

    hideAlert(element) {
      if (!element) return;
      element.textContent = '';
      element.classList.add('hidden');
    }
  };

  window.Hader = Hader;

  // Home page upcoming events loader
  const eventsContainer = document.getElementById('events-container');
  if (!eventsContainer) return;

  const loadingEl = document.getElementById('events-loading');
  const errorEl = document.getElementById('events-error');
  const errorMsgEl = document.getElementById('events-error-message');
  const emptyEl = document.getElementById('events-empty');
  const retryBtn = document.getElementById('retry-events-btn');

  function renderEventCard(event) {
    const isFull = event.availableSeats <= 0;
    const badgeClass = isFull ? 'badge-danger' : 'badge-success';
    const badgeText = isFull
      ? 'اكتملت المقاعد'
      : `متاح ${event.availableSeats} مقعد`;

    return `
      <article class="event-card">
        <div class="event-card-top">
          <div class="event-card-header">
            <h3 class="event-title">${Hader.escapeHtml(event.title)}</h3>
            <span class="badge ${badgeClass}">${Hader.escapeHtml(badgeText)}</span>
          </div>
          <p class="event-description">${Hader.escapeHtml(event.description)}</p>
          <div class="event-meta">
            <div class="meta-item">
              <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
              <span>${Hader.escapeHtml(Hader.formatDate(event.date))}</span>
            </div>
            <div class="meta-item">
              <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M12 21s-6-5.686-6-10a6 6 0 1 1 12 0c0 4.314-6 10-6 10z" />
                <circle cx="12" cy="11" r="2.5" />
              </svg>
              <span>${Hader.escapeHtml(event.location)}</span>
            </div>
          </div>
        </div>
        <a href="/event.html?id=${encodeURIComponent(event._id)}" class="btn ${isFull ? 'btn-secondary' : 'btn-primary'} btn-block">
          ${isFull ? 'عرض التفاصيل' : 'التفاصيل والتسجيل'}
        </a>
      </article>
    `;
  }

  async function loadUpcomingEvents() {
    loadingEl.classList.remove('hidden');
    errorEl.classList.add('hidden');
    emptyEl.classList.add('hidden');
    eventsContainer.classList.add('hidden');

    try {
      const result = await Hader.apiRequest('/api/events', { method: 'GET' });
      const events = Array.isArray(result.data) ? result.data : [];

      loadingEl.classList.add('hidden');

      if (events.length === 0) {
        emptyEl.classList.remove('hidden');
        return;
      }

      eventsContainer.innerHTML = events.map(renderEventCard).join('');
      eventsContainer.classList.remove('hidden');
    } catch (error) {
      loadingEl.classList.add('hidden');
      errorMsgEl.textContent = error.message || 'تعذر تحميل الفعاليات القادمة';
      errorEl.classList.remove('hidden');
    }
  }

  if (retryBtn) {
    retryBtn.addEventListener('click', loadUpcomingEvents);
  }

  loadUpcomingEvents();
})();
