(function () {
  const loginForm = document.getElementById('admin-login-form');
  if (!loginForm) return;

  const passwordInput = document.getElementById('admin-password');
  const toggleBtn = document.getElementById('toggle-password-btn');
  const alertEl = document.getElementById('login-alert');
  const submitBtn = document.getElementById('login-submit-btn');

  if (toggleBtn && passwordInput) {
    toggleBtn.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';
      passwordInput.type = isPassword ? 'text' : 'password';
      toggleBtn.textContent = isPassword ? 'إخفاء' : 'عرض';
    });
  }

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    window.Hader.hideAlert(alertEl);

    const password = passwordInput.value;
    if (!password) {
      window.Hader.showAlert(alertEl, 'يرجى إدخال كلمة المرور');
      return;
    }

    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'جاري التحقق...';

    try {
      await window.Hader.apiRequest('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ password })
      });

      window.location.href = '/admin-dashboard.html';
    } catch (error) {
      window.Hader.showAlert(alertEl, error.message || 'فشل تسجيل الدخول');
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
})();
