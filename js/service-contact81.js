(() => { const services = {"medicina-general": "Medicina general a domicilio", "medicina-especializada": "Medicina de especialidad a domicilio", "kinesiologia": "Kinesiología motora y respiratoria a domicilio", "fonoaudiologia": "Fonoaudiología a domicilio", "terapia-ocupacional": "Terapia ocupacional a domicilio", "psicologia": "Psicología presencial y online", "educacion-para-la-salud": "Educación para la salud", "cuidadores-a-domicilio": "Cuidadores a domicilio", "acompanamiento-adulto-mayor": "Acompañamiento del adulto mayor a domicilio", "nutricion": "Atención nutricional a domicilio", "servicios-adicionales": "Servicios adicionales"}; const slug = new URLSearchParams(location.search).get("servicio"); const select = document.querySelector('#contactForm select[name="service"]'); if (select && Object.prototype.hasOwnProperty.call(services,slug)) select.value = services[slug];  
  // DS88: preselect the commune using the existing validated public contact combobox.
  const requested = new URLSearchParams(location.search).get('comuna');
  if (requested && typeof CHILE_LOCATION_DATA !== 'undefined' && typeof enableCommuneField === 'function') {
    const region = 'Metropolitana de Santiago';
    const slugify = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const commune = (CHILE_LOCATION_DATA[region] || []).find(name => slugify(name) === requested || (name === 'Tiltil' && requested === 'til-til'));
    if (commune && regionInput && communeInput) {
      regionInput.value = region;
      enableCommuneField(region);
      communeInput.value = commune;
    }
  }
})();
