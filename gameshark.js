document.querySelectorAll('.copy-code').forEach(button => {
  button.addEventListener('click', async () => {
    const code = document.getElementById(button.dataset.code);
    const status = button.nextElementSibling;
    try {
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = 'Copied!';
    } catch (_) {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Selected. Copy using your browser.';
    }
  });
});
