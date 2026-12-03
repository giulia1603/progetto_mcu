document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-password-toggle]').forEach((button) => {
    const inputId = button.getAttribute('aria-controls');
    const password = inputId ? document.getElementById(inputId) : null;
    if (!password) return;

    button.addEventListener('click', () => {
      const reveal = password.type === 'password';
      password.type = reveal ? 'text' : 'password';
      button.textContent = reveal ? 'Nascondi' : 'Mostra';
      button.setAttribute('aria-pressed', String(reveal));
      button.setAttribute('aria-label', reveal ? 'Nascondi password' : 'Mostra password');
    });
  });
});
