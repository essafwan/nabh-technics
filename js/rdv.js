// Set min date to today
const dateInput = document.getElementById('date');
if (dateInput) {
  const today = new Date().toISOString().split('T')[0];
  dateInput.setAttribute('min', today);
}

// Steps indicator
const steps = document.querySelectorAll('.form-step');
const stepFields = {
  0: ['prenom', 'nom', 'telephone', 'email', 'adresse'],
  1: ['service'],
  2: ['date'],
};

function updateSteps() {
  let currentStep = 0;
  if (
    document.getElementById('prenom')?.value.trim() &&
    document.getElementById('nom')?.value.trim() &&
    document.getElementById('telephone')?.value.trim() &&
    document.getElementById('email')?.value.trim() &&
    document.getElementById('adresse')?.value.trim()
  ) currentStep = 1;
  if (currentStep === 1 && document.getElementById('service')?.value) currentStep = 2;
  if (currentStep === 2 && document.getElementById('date')?.value) currentStep = 3;

  steps.forEach((step, i) => {
    step.classList.remove('active', 'done');
    if (i < currentStep) step.classList.add('done');
    else if (i === currentStep) step.classList.add('active');
  });
}

document.querySelectorAll('#rdvForm input, #rdvForm select').forEach(el => {
  el.addEventListener('input', updateSteps);
  el.addEventListener('change', updateSteps);
});

// Form submission
const form = document.getElementById('rdvForm');
const successMsg = document.getElementById('formSuccess');

if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let valid = true;

    form.querySelectorAll('[required]').forEach(field => {
      field.classList.remove('error');
      if (!field.value.trim()) {
        field.classList.add('error');
        valid = false;
      }
    });

    if (!valid) return;

    const btn = form.querySelector('button[type="submit"]');
    btn.textContent = 'Envoi en cours...';
    btn.disabled = true;

    // Save to localStorage for admin panel
    const rdv = {
      id:        Date.now().toString(),
      status:    'pending',
      prenom:    form.querySelector('[name="prenom"]')?.value.trim()    || form.querySelector('#prenom')?.value.trim()    || '',
      nom:       form.querySelector('[name="nom"]')?.value.trim()       || form.querySelector('#nom')?.value.trim()       || '',
      telephone: form.querySelector('[name="telephone"]')?.value.trim() || form.querySelector('#telephone')?.value.trim() || '',
      email:     form.querySelector('[name="email"]')?.value.trim()     || form.querySelector('#email')?.value.trim()     || '',
      adresse:   form.querySelector('[name="adresse"]')?.value.trim()   || form.querySelector('#adresse')?.value.trim()   || '',
      service:   form.querySelector('[name="service"]')?.value          || form.querySelector('#service')?.value          || '',
      date:      form.querySelector('[name="date"]')?.value             || form.querySelector('#date')?.value             || '',
      creneau:   form.querySelector('[name="heure"]')?.value             || form.querySelector('#heure')?.value             || '',
      message:   form.querySelector('[name="message"]')?.value.trim()   || form.querySelector('#message')?.value.trim()   || '',
      createdAt: new Date().toISOString(),
    };
    const stored = JSON.parse(localStorage.getItem('nabh_rdvs') || '[]');
    stored.push(rdv);
    localStorage.setItem('nabh_rdvs', JSON.stringify(stored));

    setTimeout(() => {
      form.reset();
      btn.textContent = 'Confirmer ma demande de RDV →';
      btn.disabled = false;
      successMsg.classList.add('visible');
      updateSteps();
      successMsg.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 1200);
  });

  form.querySelectorAll('[required]').forEach(field => {
    field.addEventListener('input', () => field.classList.remove('error'));
  });
}
