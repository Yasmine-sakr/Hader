(function () {
  const eventForm = document.getElementById('event-form');
  if (!eventForm) return;

  const dashboardAlertEl = document.getElementById('dashboard-alert');
  const formAlertEl = document.getElementById('event-form-alert');
  const formTitleEl = document.getElementById('event-form-title');
  const editingIdInput = document.getElementById('editing-event-id');
  const titleInput = document.getElementById('event-title-input');
  const dateInput = document.getElementById('event-date-input');
  const capacityInput = document.getElementById('event-capacity-input');
  const locationInput = document.getElementById('event-location-input');
  const descriptionInput = document.getElementById('event-description-input');
  const submitBtn = document.getElementById('event-submit-btn');
  const cancelEditBtn = document.getElementById('cancel-edit-btn');

  const statTotalEvents = document.getElementById('stat-total-events');
  const statUpcomingEvents = document.getElementById('stat-upcoming-events');
  const statTotalRegistrations = document.getElementById('stat-total-registrations');

  const loadingEl = document.getElementById('admin-events-loading');
  const emptyEl = document.getElementById('admin-events-empty');
  const tableWrapEl = document.getElementById('admin-events-table-wrap');
  const tbodyEl = document.getElementById('admin-events-tbody');
  const refreshBtn = document.getElementById('refresh-events-btn');
  const logoutBtn = document.getElementById('logout-btn');

  const registrationsPanel = document.getElementById('registrations-panel');
  const registrationsHeading = document.getElementById('registrations-heading');
  const registrationsMeta = document.getElementById('registrations-event-meta');
  const registrationsLoading = document.getElementById('registrations-loading');
  const registrationsEmpty = document.getElementById('registrations-empty');
  const registrationsTableWrap = document.getElementById('registrations-table-wrap');
  const registrationsTbody = document.getElementById('registrations-tbody');
  const closeRegistrationsBtn = document.getElementById('close-registrations-btn');

  const deleteModal = document.getElementById('delete-modal');
  const deleteModalMessage = document.getElementById('delete-modal-message');
  const cancelDeleteBtn = document.getElementById('cancel-delete-btn');
  const confirmDeleteBtn = document.getElementById('confirm-delete-btn');

  let cachedEvents = [];
  let pendingDeleteId = null;
  let activeRegistrationsEventId = null;

  function handleAuthFailure(error) {
    if (error && error.status === 401) {
      window.location.href = '/admin-login.html';
      return true;
    }
    return false;
  }

  function toDatetimeLocalValue(isoDate) {
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function resetFormToCreate() {
    editingIdInput.value = '';
    eventForm.reset();
    formTitleEl.textContent = 'إضافة فعالية جديدة';
    submitBtn.textContent = 'إضافة الفعالية';
    cancelEditBtn.classList.add('hidden');
    window.Hader.hideAlert(formAlertEl);
  }

  function startEditEvent(eventId) {
    const event = cachedEvents.find((item) => item._id === eventId);
    if (!event) return;

    editingIdInput.value = event._id;
    titleInput.value = event.title;
    dateInput.value = toDatetimeLocalValue(event.date);
    capacityInput.value = event.capacity;
    locationInput.value = event.location;
    descriptionInput.value = event.description;

    formTitleEl.textContent = 'تعديل بيانات الفعالية';
    submitBtn.textContent = 'حفظ التعديلات';
    cancelEditBtn.classList.remove('hidden');
    window.Hader.hideAlert(formAlertEl);
    eventForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function updateStats(events) {
    const totalEvents = events.length;
    const upcomingEvents = events.filter((e) => !e.isPast).length;
    const totalRegistrations = events.reduce(
      (sum, e) => sum + (e.registrationsCount || 0),
      0
    );

    statTotalEvents.textContent = totalEvents;
    statUpcomingEvents.textContent = upcomingEvents;
    statTotalRegistrations.textContent = totalRegistrations;
  }

  function renderEventsTable(events) {
    tbodyEl.innerHTML = events
      .map((event) => {
        let statusBadge = '<span class="badge badge-success">قادمة</span>';
        if (event.isPast) {
          statusBadge = '<span class="badge badge-neutral">منتهية</span>';
        } else if (event.availableSeats <= 0) {
          statusBadge = '<span class="badge badge-danger">مكتملة</span>';
        }

        return `
          <tr>
            <td><strong>${window.Hader.escapeHtml(event.title)}</strong></td>
            <td>${window.Hader.escapeHtml(window.Hader.formatShortDate(event.date))}</td>
            <td>${window.Hader.escapeHtml(event.location)}</td>
            <td>${window.Hader.escapeHtml(event.registrationsCount)} / ${window.Hader.escapeHtml(event.capacity)}</td>
            <td>${statusBadge}</td>
            <td>
              <div class="table-actions">
                <button type="button" class="btn btn-outline-primary btn-sm" data-action="registrations" data-id="${window.Hader.escapeHtml(event._id)}">المسجّلون</button>
                <button type="button" class="btn btn-secondary btn-sm" data-action="edit" data-id="${window.Hader.escapeHtml(event._id)}">تعديل</button>
                <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${window.Hader.escapeHtml(event._id)}">حذف</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  async function loadAdminEvents() {
    loadingEl.classList.remove('hidden');
    emptyEl.classList.add('hidden');
    tableWrapEl.classList.add('hidden');

    try {
      const result = await window.Hader.apiRequest('/api/admin/events', { method: 'GET' });
      cachedEvents = Array.isArray(result.data) ? result.data : [];

      loadingEl.classList.add('hidden');
      updateStats(cachedEvents);

      if (cachedEvents.length === 0) {
        emptyEl.classList.remove('hidden');
        return;
      }

      renderEventsTable(cachedEvents);
      tableWrapEl.classList.remove('hidden');
    } catch (error) {
      if (handleAuthFailure(error)) return;
      loadingEl.classList.add('hidden');
      window.Hader.showAlert(dashboardAlertEl, error.message || 'تعذر تحميل الفعاليات');
    }
  }

  async function loadEventRegistrations(eventId) {
    activeRegistrationsEventId = eventId;
    registrationsPanel.classList.remove('hidden');
    registrationsLoading.classList.remove('hidden');
    registrationsEmpty.classList.add('hidden');
    registrationsTableWrap.classList.add('hidden');

    try {
      const result = await window.Hader.apiRequest(
        `/api/admin/events/${encodeURIComponent(eventId)}/registrations`,
        { method: 'GET' }
      );
      const { event, registrations } = result.data;

      registrationsHeading.textContent = `المسجّلون في: ${event.title}`;
      registrationsMeta.textContent = `إجمالي المسجّلين: ${registrations.length} من أصل ${event.capacity} مقعد`;

      registrationsLoading.classList.add('hidden');

      if (!registrations || registrations.length === 0) {
        registrationsEmpty.classList.remove('hidden');
      } else {
        registrationsTbody.innerHTML = registrations
          .map(
            (reg) => `
              <tr>
                <td><strong>${window.Hader.escapeHtml(reg.name)}</strong></td>
                <td class="ltr-cell">${window.Hader.escapeHtml(reg.email)}</td>
                <td class="ltr-cell">${window.Hader.escapeHtml(reg.phone)}</td>
                <td><span class="badge badge-success" style="direction:ltr;">${window.Hader.escapeHtml(reg.code)}</span></td>
                <td>${window.Hader.escapeHtml(window.Hader.formatShortDate(reg.createdAt))}</td>
              </tr>
            `
          )
          .join('');
        registrationsTableWrap.classList.remove('hidden');
      }

      registrationsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      if (handleAuthFailure(error)) return;
      registrationsLoading.classList.add('hidden');
      window.Hader.showAlert(dashboardAlertEl, error.message || 'تعذر تحميل المسجّلين');
    }
  }

  function openDeleteModal(eventId) {
    const event = cachedEvents.find((item) => item._id === eventId);
    if (!event) return;
    pendingDeleteId = eventId;
    deleteModalMessage.textContent = `هل أنت متأكد من حذف فعالية "${event.title}"؟ سيتم حذف جميع التسجيلات المرتبطة بها نهائيًا.`;
    deleteModal.classList.remove('hidden');
  }

  function closeDeleteModal() {
    pendingDeleteId = null;
    deleteModal.classList.add('hidden');
  }

  eventForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    window.Hader.hideAlert(formAlertEl);
    window.Hader.hideAlert(dashboardAlertEl);

    const editingId = editingIdInput.value.trim();
    const rawDate = dateInput.value;
    const parsedDate = rawDate ? new Date(rawDate) : null;

    const payload = {
      title: titleInput.value.trim(),
      date: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : '',
      capacity: Number(capacityInput.value),
      location: locationInput.value.trim(),
      description: descriptionInput.value.trim()
    };

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = editingId ? 'جاري حفظ التعديلات...' : 'جاري الإضافة...';

    try {
      const url = editingId
        ? `/api/admin/events/${encodeURIComponent(editingId)}`
        : '/api/admin/events';
      const method = editingId ? 'PUT' : 'POST';

      const result = await window.Hader.apiRequest(url, {
        method,
        body: JSON.stringify(payload)
      });

      resetFormToCreate();
      window.Hader.showAlert(dashboardAlertEl, result.message, 'success');
      await loadAdminEvents();

      if (editingId && activeRegistrationsEventId === editingId) {
        await loadEventRegistrations(editingId);
      }
    } catch (error) {
      if (handleAuthFailure(error)) return;
      window.Hader.showAlert(formAlertEl, error.message || 'تعذر حفظ الفعالية');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = editingIdInput.value.trim()
        ? 'حفظ التعديلات'
        : 'إضافة الفعالية';
    }
  });

  cancelEditBtn.addEventListener('click', resetFormToCreate);
  refreshBtn.addEventListener('click', loadAdminEvents);

  tbodyEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const action = btn.getAttribute('data-action');
    const id = btn.getAttribute('data-id');

    if (action === 'edit') {
      startEditEvent(id);
    } else if (action === 'delete') {
      openDeleteModal(id);
    } else if (action === 'registrations') {
      loadEventRegistrations(id);
    }
  });

  cancelDeleteBtn.addEventListener('click', closeDeleteModal);

  confirmDeleteBtn.addEventListener('click', async () => {
    if (!pendingDeleteId) return;
    const idToDelete = pendingDeleteId;
    confirmDeleteBtn.disabled = true;
    confirmDeleteBtn.textContent = 'جاري الحذف...';

    try {
      const result = await window.Hader.apiRequest(
        `/api/admin/events/${encodeURIComponent(idToDelete)}`,
        { method: 'DELETE' }
      );

      closeDeleteModal();
      window.Hader.showAlert(dashboardAlertEl, result.message, 'success');

      if (editingIdInput.value === idToDelete) {
        resetFormToCreate();
      }
      if (activeRegistrationsEventId === idToDelete) {
        activeRegistrationsEventId = null;
        registrationsPanel.classList.add('hidden');
      }

      await loadAdminEvents();
    } catch (error) {
      if (handleAuthFailure(error)) return;
      closeDeleteModal();
      window.Hader.showAlert(dashboardAlertEl, error.message || 'تعذر حذف الفعالية');
    } finally {
      confirmDeleteBtn.disabled = false;
      confirmDeleteBtn.textContent = 'نعم، احذف الفعالية';
    }
  });

  closeRegistrationsBtn.addEventListener('click', () => {
    activeRegistrationsEventId = null;
    registrationsPanel.classList.add('hidden');
  });

  logoutBtn.addEventListener('click', async () => {
    logoutBtn.disabled = true;
    try {
      await window.Hader.apiRequest('/api/admin/logout', { method: 'POST' });
    } catch {
      // Redirect even if session already expired
    } finally {
      window.location.href = '/admin-login.html';
    }
  });

  loadAdminEvents();
})();
