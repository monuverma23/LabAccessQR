const form = document.getElementById('contactForm');
const responseEl = document.getElementById('formResponse');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = {
    name: form.name.value.trim(),
    email: form.email.value.trim(),
    message: form.message.value.trim(),
  };

  responseEl.textContent = 'Sending...';

  try {
    const response = await fetch('/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Unable to send registration.');
    }

    const result = await response.json();
    responseEl.textContent = result.message || 'Registration submitted successfully!';
    form.reset();
  } catch (error) {
    responseEl.textContent = 'Sorry, something went wrong. Please try again.';
    console.error(error);
  }
});
