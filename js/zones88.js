(() => {
  const select = document.getElementById('z-select');
  const go = document.getElementById('z-go');
  if (select && go) {
    go.disabled = !select.value;
    select.addEventListener('change', () => { go.disabled = !select.value; });
    go.addEventListener('click', () => {
      if (/^\/zonas\/[a-z0-9-]+$/.test(select.value)) location.assign(select.value);
    });
  }
  const search = document.getElementById('z-search');
  if (!search) return;
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '');
  const groups = [...document.querySelectorAll('[data-zone-group]')];
  const count = document.getElementById('z-count');
  const empty = document.getElementById('z-empty');
  function filter() {
    let visible = 0;
    const term = normalize(search.value);
    for (const group of groups) {
      let matched = 0;
      for (const link of group.querySelectorAll('[data-zone-name]')) {
        link.hidden = !normalize(link.dataset.zoneName).includes(term);
        if (!link.hidden) matched++;
      }
      group.hidden = matched === 0;
      visible += matched;
    }
    count.textContent = visible + (visible === 1 ? ' comuna con cobertura' : ' comunas con cobertura');
    empty.hidden = visible !== 0;
  }
  search.addEventListener('input', filter);
})();
