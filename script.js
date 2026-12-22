/* =========================================================
   CONFIGURATION DES ANNÉES PAR FAMILLE
   ========================================================= */
const CATEGORY_DEFAULT_YEAR = {
  albanie: 2026,
  majorque: 2024,
  paris: 2026,
  lifestyle: 2026
};

const CATEGORY_LABELS = {
  albanie: 'Albanie',
  majorque: 'Majorque',
  paris: 'Paris',
  lifestyle: 'Lifestyle'
};

const BASE_YEARS = [2026, 2025, 2024];
const YEAR_PAGE_SIZE = 6;

/* =========================================================
   SOUVENIRS
   Les photos et vidéos sont stockées sur Cloudflare, pas dans ce dossier.
   Pour en ajouter ou en supprimer : bouton « Ajouter » et corbeille du site.
   ========================================================= */
const SERVEUR = 'https://journal2bord-photos.pages.dev';
const CLOUD_MEMORIES = [];   // en ligne, visibles par tout le monde (le plus récent en premier)
const CUSTOM_MEMORIES = [];  // anciens ajouts, enregistrés seulement sur cet appareil

function getAllMemories() {
  return [...CUSTOM_MEMORIES, ...CLOUD_MEMORIES];
}

function getItemYear(item) {
  return item.year || CATEGORY_DEFAULT_YEAR[item.category] || 2026;
}

function getUniqueMemories() {
  const seen = new Set();
  const unique = [];
  for (const item of getAllMemories()) {
    const key = item.empreinte || item.src;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }
  return unique;
}

/* ==================== NAVIGATION ==================== */
const views = document.querySelectorAll('.view');
const navLinks = document.querySelectorAll('.nav-link');
const mainNav = document.getElementById('mainNav');
const burgerBtn = document.getElementById('burgerBtn');

function switchView(viewName, updateHash = true) {
  const target = document.getElementById(`view-${viewName}`);
  if (!target) return;

  views.forEach((v) => v.classList.toggle('active', v.id === `view-${viewName}`));
  navLinks.forEach((btn) => btn.classList.toggle('active', btn.dataset.nav === viewName));

  if (mainNav.classList.contains('open')) {
    mainNav.classList.remove('open');
    burgerBtn.setAttribute('aria-expanded', 'false');
  }

  if (viewName === 'annees') resetYearSelection();
  if (viewName === 'voyages') initOrResizeGlobe();

  if (updateHash) history.replaceState(null, '', `#${viewName}`);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.addEventListener('click', (e) => {
  const trigger = e.target.closest('[data-nav]');
  if (trigger) {
    e.preventDefault();
    switchView(trigger.dataset.nav);
  }
});

burgerBtn.addEventListener('click', () => {
  const isOpen = mainNav.classList.toggle('open');
  burgerBtn.setAttribute('aria-expanded', String(isOpen));
});

/* ==================== GALERIES & CARTES (SANS COMMENTAIRE SOUS LES PHOTOS) ==================== */
let currentLightboxList = [];
let currentLightboxIndex = 0;

function createMemoryCard(item, indexInList, listRef, showCategoryTag = false) {
  const card = document.createElement('article');
  card.className = 'memory-card';
  card.dataset.type = item.type;
  const itemYear = getItemYear(item);

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'memory-media';

  if (item.type === 'image') {
    const img = document.createElement('img');
    img.src = item.src;
    img.alt = item.title || 'Souvenir';
    img.loading = 'lazy';
    mediaWrap.appendChild(img);

    const badge = document.createElement('span');
    badge.className = 'media-badge';
    badge.textContent = showCategoryTag
      ? `${CATEGORY_LABELS[item.category] || item.category} • ${itemYear}`
      : `${itemYear}`;
    mediaWrap.appendChild(badge);

    mediaWrap.addEventListener('click', () => {
      const imageOnlyList = listRef.filter((m) => m.type === 'image');
      openLightbox(imageOnlyList, Math.max(0, imageOnlyList.indexOf(item)));
    });
  } else {
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    if (item.poster) video.poster = item.poster;

    const source = document.createElement('source');
    source.src = item.src;
    if (item.mime) source.type = item.mime;
    video.appendChild(source);
    mediaWrap.appendChild(video);

    const badge = document.createElement('span');
    badge.className = 'media-badge';
    badge.textContent = showCategoryTag
      ? `${CATEGORY_LABELS[item.category] || item.category} • ▶`
      : `VIDÉO ▶`;
    mediaWrap.appendChild(badge);
  }

  if (item.customId || item.cloudId) {
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'memory-delete-btn';
    delBtn.title = 'Supprimer ce souvenir';
    delBtn.setAttribute('aria-label', 'Supprimer ce souvenir');
    delBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" /></svg>';
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeMemory(item);
    });
    mediaWrap.appendChild(delBtn);
  }

  card.append(mediaWrap);
  return card;
}

function renderCategory(category, filter = 'all') {
  const grid = document.getElementById(`grid-${category}`);
  if (!grid) return;

  const allItems = getAllMemories().filter((m) => m.category === category);
  const filtered = filter === 'all' ? allItems : allItems.filter((m) => m.type === filter);

  grid.innerHTML = '';
  filtered.forEach((item, idx) => grid.appendChild(createMemoryCard(item, idx, filtered, false)));

  const bar = document.querySelector(`.filter-bar[data-filter-for="${category}"]`);
  if (bar) {
    bar.querySelector('.cnt-all').textContent = allItems.length;
    bar.querySelector('.cnt-img').textContent = allItems.filter((m) => m.type === 'image').length;
    bar.querySelector('.cnt-vid').textContent = allItems.filter((m) => m.type === 'video').length;
    if (category === 'majorque') bar.hidden = allItems.length === 0;
  }

  if (category === 'majorque') {
    const emptyBox = document.getElementById('majorqueEmptyState');
    if (emptyBox) emptyBox.style.display = allItems.length > 0 ? 'none' : 'block';
  }
}

function renderFeatured() {
  const featuredGrid = document.getElementById('featuredGrid');
  if (!featuredGrid) return;
  const featuredItems = getAllMemories().filter((m) => m.featured);
  featuredGrid.innerHTML = '';
  featuredItems.forEach((item, idx) => featuredGrid.appendChild(createMemoryCard(item, idx, featuredItems, true)));
}

/* ==================== ONGLET ANNÉES ==================== */
let selectedYear = null;
let activeYearMediaType = 'all';
let currentYearPage = 1;

function getAvailableYears() {
  const yearSet = new Set(BASE_YEARS);
  getAllMemories().forEach((m) => yearSet.add(getItemYear(m)));
  return Array.from(yearSet).sort((a, b) => b - a);
}

function buildYearPickerCards() {
  const pickerGrid = document.getElementById('yearPickerGrid');
  if (!pickerGrid) return;

  const uniqueItems = getUniqueMemories();
  pickerGrid.innerHTML = '';

  getAvailableYears().forEach((yr) => {
    const itemsOfYear = uniqueItems.filter((m) => getItemYear(m) === yr);
    const coverItem = itemsOfYear.find((m) => m.type === 'image' && m.featured) || itemsOfYear.find((m) => m.type === 'image');
    const categories = Array.from(new Set(itemsOfYear.map((m) => CATEGORY_LABELS[m.category] || m.category)));
    const photosCount = itemsOfYear.filter((m) => m.type === 'image').length;
    const videosCount = itemsOfYear.filter((m) => m.type === 'video').length;

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'year-card';
    card.innerHTML = `
      <div class="year-card-cover">
        <img src="${coverItem ? coverItem.src : `${SERVEUR}/fichiers/fixes/accueil.jpg`}" alt="Souvenirs de ${yr}" loading="lazy" />
        <div class="year-card-overlay">
          <span class="year-card-big">${yr}</span>
          <span class="year-card-badge">${itemsOfYear.length} souvenir${itemsOfYear.length > 1 ? 's' : ''}</span>
        </div>
      </div>
      <div class="year-card-body">
        <span class="year-card-chapters">${categories.length ? categories.join(' • ') : 'Archives'}</span>
        <p class="year-card-desc">${photosCount} photo${photosCount > 1 ? 's' : ''}${videosCount > 0 ? ` et ${videosCount} vidéo${videosCount > 1 ? 's' : ''}` : ''} de notre année ${yr}.</p>
        <span class="year-card-cta">Ouvrir l’année ${yr} →</span>
      </div>
    `;
    card.addEventListener('click', () => openYearAlbum(yr));
    pickerGrid.appendChild(card);
  });
}

function buildYearSwitcherButtons() {
  const yearBar = document.getElementById('yearFilterBar');
  if (!yearBar) return;
  const uniqueItems = getUniqueMemories();
  yearBar.innerHTML = '';

  getAvailableYears().forEach((yr) => {
    const count = uniqueItems.filter((m) => getItemYear(m) === yr).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-btn ${Number(selectedYear) === Number(yr) ? 'active' : ''}`;
    btn.dataset.year = String(yr);
    btn.textContent = `${yr} (${count})`;
    yearBar.appendChild(btn);
  });
}

function resetYearSelection() {
  selectedYear = null;
  activeYearMediaType = 'all';
  currentYearPage = 1;
  document.getElementById('yearPickerGrid').hidden = false;
  document.getElementById('yearWorkspace').hidden = true;
  document.getElementById('yearsBannerLead').textContent =
    'Choisis obligatoirement une année ci-dessous pour ouvrir son chapitre souvenir et parcourir ses moments page par page.';
}

function openYearAlbum(yr) {
  selectedYear = Number(yr);
  activeYearMediaType = 'all';
  currentYearPage = 1;

  document.getElementById('yearPickerGrid').hidden = true;
  document.getElementById('yearWorkspace').hidden = false;
  document.getElementById('yearsBannerLead').textContent =
    `Tu explores uniquement les souvenirs de l’année ${selectedYear}. Change d’année ou de page avec les boutons ci-dessous.`;

  document.querySelectorAll('#yearTypeFilterBar .filter-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.mediaType === 'all');
  });

  buildYearSwitcherButtons();
  renderSelectedYearPage();
}

function renderSelectedYearPage() {
  if (!selectedYear) return;

  const uniqueItems = getUniqueMemories();
  const byYear = uniqueItems.filter((m) => Number(getItemYear(m)) === Number(selectedYear));
  const filtered = activeYearMediaType === 'all' ? byYear : byYear.filter((m) => m.type === activeYearMediaType);

  const totalPages = Math.max(1, Math.ceil(filtered.length / YEAR_PAGE_SIZE));
  currentYearPage = Math.min(Math.max(1, currentYearPage), totalPages);

  const startIdx = (currentYearPage - 1) * YEAR_PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + YEAR_PAGE_SIZE);

  document.getElementById('selectedYearTitle').textContent = `Année ${selectedYear}`;
  document.getElementById('selectedYearEyebrow').textContent =
    `CHAPITRE ${selectedYear} • ${filtered.length} SOUVENIR${filtered.length > 1 ? 'S' : ''}`;

  const grid = document.getElementById('grid-annees');
  grid.innerHTML = '';
  pageItems.forEach((item, idx) => grid.appendChild(createMemoryCard(item, idx, filtered, true)));

  const emptyBox = document.getElementById('yearEmptyState');
  const paginationBar = document.getElementById('yearPagination');

  if (filtered.length === 0) {
    emptyBox.hidden = false;
    paginationBar.hidden = true;
    document.getElementById('yearPageSummary').textContent = '0 souvenir';
  } else {
    emptyBox.hidden = true;
    paginationBar.hidden = false;
    document.getElementById('yearPageIndicator').textContent = `Page ${currentYearPage} / ${totalPages}`;
    document.getElementById('yearPageSummary').textContent = `Page ${currentYearPage} sur ${totalPages}`;
    document.getElementById('yearPrevPageBtn').disabled = currentYearPage <= 1;
    document.getElementById('yearNextPageBtn').disabled = currentYearPage >= totalPages;
  }
}

document.getElementById('backToYearsBtn').addEventListener('click', resetYearSelection);
document.getElementById('yearFilterBar').addEventListener('click', (e) => {
  const btn = e.target.closest('.filter-btn');
  if (btn) openYearAlbum(Number(btn.dataset.year));
});
document.getElementById('yearTypeFilterBar').addEventListener('click', (e) => {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;
  document.querySelectorAll('#yearTypeFilterBar .filter-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  activeYearMediaType = btn.dataset.mediaType;
  currentYearPage = 1;
  renderSelectedYearPage();
});
document.getElementById('yearPrevPageBtn').addEventListener('click', () => {
  if (currentYearPage > 1) {
    currentYearPage -= 1;
    renderSelectedYearPage();
  }
});
document.getElementById('yearNextPageBtn').addEventListener('click', () => {
  currentYearPage += 1;
  renderSelectedYearPage();
});

function updateHomeStats() {
  const uniqueItems = getUniqueMemories();
  document.getElementById('statPhotos').textContent = uniqueItems.filter((m) => m.type === 'image').length;
  document.getElementById('statVideos').textContent = uniqueItems.filter((m) => m.type === 'video').length;

  ['albanie', 'majorque', 'paris', 'lifestyle'].forEach((cat) => {
    const el = document.getElementById(`count-${cat}`);
    if (!el) return;
    const count = getAllMemories().filter((m) => m.category === cat).length;
    el.textContent = cat === 'lifestyle' ? `${count} instants` : `${count} souvenir${count > 1 ? 's' : ''}`;
  });
}

function renderAllAlbums() {
  updateHomeStats();
  renderFeatured();
  ['albanie', 'majorque', 'paris', 'lifestyle'].forEach((cat) => {
    const activeBtn = document.querySelector(`.filter-bar[data-filter-for="${cat}"] .filter-btn.active`);
    renderCategory(cat, activeBtn ? activeBtn.dataset.filter : 'all');
  });
  buildYearPickerCards();
  if (selectedYear) {
    buildYearSwitcherButtons();
    renderSelectedYearPage();
  }
}

document.querySelectorAll('.filter-bar[data-filter-for]').forEach((bar) => {
  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    bar.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderCategory(bar.dataset.filterFor, btn.dataset.filter);
  });
});

/* ==================== LIGHTBOX ==================== */
const lightbox = document.getElementById('lightbox');
const lbImage = document.getElementById('lbImage');

function updateLightbox() {
  const item = currentLightboxList[currentLightboxIndex];
  if (!item) return;
  lbImage.src = item.src;
  lbImage.alt = item.title || 'Souvenir';
  document.getElementById('lbCounter').textContent = `${currentLightboxIndex + 1} / ${currentLightboxList.length}`;
}

function openLightbox(list, index) {
  currentLightboxList = list;
  currentLightboxIndex = index;
  updateLightbox();
  lightbox.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  lightbox.hidden = true;
  document.body.style.overflow = '';
}

function stepLightbox(delta) {
  if (!currentLightboxList.length) return;
  currentLightboxIndex = (currentLightboxIndex + delta + currentLightboxList.length) % currentLightboxList.length;
  updateLightbox();
}

document.getElementById('lbClose').addEventListener('click', closeLightbox);
document.getElementById('lbPrev').addEventListener('click', () => stepLightbox(-1));
document.getElementById('lbNext').addEventListener('click', () => stepLightbox(1));
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener('keydown', (e) => {
  if (lightbox.hidden) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') stepLightbox(-1);
  if (e.key === 'ArrowRight') stepLightbox(1);
});

/* ==================== GLOBE 3D ANIMÉ (DA ROSE PÂLE & OR) : TARBES -> THAÏLANDE ==================== */
let globeController = null;

function createWorldMapTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  // Océan nacré & rose poudré harmonisé à la DA du site
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  oceanGrad.addColorStop(0, '#fffbfd');
  oceanGrad.addColorStop(0.48, '#fbe9f0');
  oceanGrad.addColorStop(1, '#f2cfdd');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Graticule champagne-or subtil
  ctx.strokeStyle = 'rgba(196, 154, 108, 0.28)';
  ctx.lineWidth = 1.2;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = ((lon + 180) / 360) * canvas.width;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = ((90 - lat) / 180) * canvas.height;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }

  const continents = [
    [[-168, 66], [-140, 70], [-110, 73], [-80, 70], [-64, 60], [-55, 48], [-67, 44], [-75, 35], [-81, 25], [-90, 21], [-97, 26], [-105, 20], [-84, 9], [-78, 9], [-92, 16], [-106, 23], [-117, 33], [-124, 42], [-136, 58], [-152, 60]],
    [[-56, 60], [-44, 60], [-20, 70], [-22, 82], [-48, 82], [-68, 76]],
    [[-78, 10], [-62, 10], [-50, 1], [-35, -6], [-39, -15], [-42, -23], [-53, -33], [-65, -44], [-68, -55], [-74, -52], [-72, -36], [-71, -18], [-81, -5]],
    [[-9, 37], [-9, 43], [-2, 43.3], [-4.5, 48.4], [2, 51], [8, 54], [10, 58], [5, 61], [16, 69], [28, 71], [42, 67], [55, 62], [52, 46], [40, 44], [29, 41], [24, 38], [16, 38], [13, 44], [7, 43.7], [3, 42.5], [-5, 36]],
    [[-6, 50], [1.5, 51], [0, 54], [-3, 58.5], [-6, 57], [-5, 53]],
    [[-17, 15], [-13, 28], [-6, 35], [10, 37], [12, 33], [25, 32], [33, 31], [43, 12], [51, 11], [41, -2], [40, -15], [35, -25], [28, -33], [18, -34], [15, -26], [12, -16], [12, -5], [9, 4], [2, 6], [-8, 5]],
    [[44, -25], [47, -25], [50, -15], [48, -13], [44, -19]],
    [[28, 41], [36, 37], [44, 38], [52, 37], [60, 42], [75, 45], [90, 50], [115, 53], [135, 55], [160, 60], [175, 66], [165, 70], [120, 73], [80, 72], [55, 68], [52, 46], [48, 30], [56, 26], [59, 22], [53, 16], [44, 13], [36, 28], [35, 34], [48, 30], [62, 25], [70, 22], [77, 8], [81, 14], [88, 22], [94, 21], [98, 16], [99, 8], [103, 1.5], [104, 10], [101, 13.5], [105, 10], [109, 13], [108, 21], [115, 22], [122, 31], [121, 39], [129, 36], [131, 43], [140, 45], [135, 35]],
    [[130, 32], [136, 34], [141, 38], [145, 44], [140, 43], [136, 37], [131, 34]],
    [[96, 5], [105, -6], [103, -2], [95, 4]],
    [[109, 1], [117, 6], [118, -2], [111, -3]],
    [[120, 18], [125, 12], [124, 6], [120, 13]],
    [[114, -22], [123, -16], [131, -12], [136, -13], [142, -11], [149, -20], [153, -28], [150, -37], [141, -38], [135, -34], [129, -32], [115, -34]],
    [[167, -46], [174, -41], [178, -37], [173, -35], [170, -43]]
  ];

  // Continents en dégradé rose pétale & or champagne
  const landGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  landGrad.addColorStop(0, '#eab2c5');
  landGrad.addColorStop(0.5, '#d988a3');
  landGrad.addColorStop(1, '#bd5e7e');
  ctx.fillStyle = landGrad;
  ctx.strokeStyle = 'rgba(140, 56, 83, 0.65)';
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(140, 56, 83, 0.16)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;

  continents.forEach((poly) => {
    ctx.beginPath();
    poly.forEach(([lon, lat], idx) => {
      const x = ((lon + 180) / 360) * canvas.width;
      const y = ((90 - lat) / 180) * canvas.height;
      idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();
    ctx.shadowBlur = 8;
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

function latLonToVector3(lat, lon, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

function createAirplaneMesh() {
  const planeGroup = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xfffdfb, emissive: 0x4d1d2d, roughness: 0.22, metalness: 0.28 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xd92638, emissive: 0x6b1220, roughness: 0.28 });

  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.017, 0.26, 16), bodyMat);
  fuselage.rotation.x = Math.PI / 2;

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.07, 16), accentMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.16;

  const wings = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.009, 0.06), accentMat);
  wings.position.set(0, 0, 0.015);

  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.06, 0.045), accentMat);
  tailFin.position.set(0, 0.03, -0.1);

  const tailStab = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.007, 0.032), bodyMat);
  tailStab.position.set(0, 0.006, -0.105);

  planeGroup.add(fuselage, nose, wings, tailFin, tailStab);
  planeGroup.scale.setScalar(1.42);
  return planeGroup;
}

function initOrResizeGlobe() {
  const stage = document.getElementById('globeStage');
  const canvas = document.getElementById('globeCanvas');
  if (!stage || !canvas || typeof THREE === 'undefined') return;
  if (globeController) { globeController.resize(); return; }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, stage.clientWidth / stage.clientHeight, 0.1, 100);
  camera.position.set(0, 0.35, 5.15);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(stage.clientWidth, stage.clientHeight);

  scene.add(new THREE.AmbientLight(0xfff6f9, 1.08));
  const keyLight = new THREE.DirectionalLight(0xffffff, 0.95);
  keyLight.position.set(5, 4, 6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xf2c4d2, 0.55);
  rimLight.position.set(-5, -2, -4);
  scene.add(rimLight);

  const globeGroup = new THREE.Group();
  scene.add(globeGroup);

  const R = 1.68;
  globeGroup.add(new THREE.Mesh(
    new THREE.SphereGeometry(R, 64, 64),
    new THREE.MeshPhongMaterial({ map: createWorldMapTexture(), shininess: 22, specular: new THREE.Color(0xf9e6ec) })
  ));

  // Halo atmosphérique rose-or
  globeGroup.add(new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.055, 48, 48),
    new THREE.MeshBasicMaterial({ color: 0xe08ca5, transparent: true, opacity: 0.22, side: THREE.BackSide })
  ));

  // Anneau décoratif champagne-or incliné autour du globe
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(R * 1.18, 0.006, 12, 120),
    new THREE.MeshBasicMaterial({ color: 0xc49a6c, transparent: true, opacity: 0.35 })
  );
  orbitRing.rotation.x = Math.PI * 0.42;
  orbitRing.rotation.y = 0.22;
  globeGroup.add(orbitRing);

  // Coordonnées Tarbes (France) -> Thaïlande
  const tarbesVec = latLonToVector3(43.2328, 0.0781, R);
  const thailandVec = latLonToVector3(13.7563, 100.5018, R);

  const originPin = new THREE.Mesh(new THREE.SphereGeometry(0.044, 18, 18), new THREE.MeshBasicMaterial({ color: 0xc49a6c }));
  originPin.position.copy(tarbesVec);
  const destPin = new THREE.Mesh(new THREE.SphereGeometry(0.05, 18, 18), new THREE.MeshBasicMaterial({ color: 0xd92638 }));
  destPin.position.copy(thailandVec);
  globeGroup.add(originPin, destPin);

  // Trajectoire courbe rouge Tarbes -> Thaïlande
  const arcPoints = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const pt = new THREE.Vector3().lerpVectors(tarbesVec, thailandVec, t).normalize();
    pt.multiplyScalar(R + Math.sin(Math.PI * t) * 0.42);
    arcPoints.push(pt);
  }
  const flightCurve = new THREE.CatmullRomCurve3(arcPoints);

  globeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(flightCurve, 72, 0.019, 10, false), new THREE.MeshBasicMaterial({ color: 0xd92638 })));
  globeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(flightCurve, 72, 0.036, 10, false), new THREE.MeshBasicMaterial({ color: 0xf48b9c, transparent: true, opacity: 0.35 })));

  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 16), new THREE.MeshBasicMaterial({ color: 0xd92638 }));
  arrowHead.position.copy(flightCurve.getPoint(0.985));
  arrowHead.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), flightCurve.getTangent(0.985).normalize());
  globeGroup.add(arrowHead);

  const airplane = createAirplaneMesh();
  globeGroup.add(airplane);

  function focusOnRoute() {
    globeGroup.rotation.x = 0.34;
    globeGroup.rotation.y = -2.38;
  }
  focusOnRoute();

  // Rotation automatique 3D douce + contrôle manuel au glisser
  let autoRotate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let isDragging = false;
  let prevX = 0;
  let prevY = 0;
  let velX = 0;
  let velY = 0;

  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    isDragging = true;
    velX = 0;
    velY = 0;
    prevX = e.clientX;
    prevY = e.clientY;
    stage.setPointerCapture(e.pointerId);
  });

  stage.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    velY = dx * 0.007;
    velX = dy * 0.006;
    globeGroup.rotation.y += velY;
    globeGroup.rotation.x = Math.max(-1.1, Math.min(1.1, globeGroup.rotation.x + velX));
    prevX = e.clientX;
    prevY = e.clientY;
  });

  function stopDragging(e) {
    if (!isDragging) return;
    isDragging = false;
    try { stage.releasePointerCapture(e.pointerId); } catch (_) {}
  }

  stage.addEventListener('pointerup', stopDragging);
  stage.addEventListener('pointercancel', stopDragging);

  const toggleBtn = document.getElementById('toggleGlobeBtn');
  if (toggleBtn) {
    const syncBtn = () => {
      toggleBtn.textContent = autoRotate ? '⏸ Pause' : '▶ Tourner';
    };
    syncBtn();
    toggleBtn.addEventListener('click', () => {
      autoRotate = !autoRotate;
      syncBtn();
    });
  }

  document.getElementById('resetGlobeBtn').addEventListener('click', () => {
    velX = 0;
    velY = 0;
    focusOnRoute();
  });

  const pinTarbesEl = document.getElementById('pinTarbes');
  const pinThailandEl = document.getElementById('pinThailand');

  function updatePinLabel(el, localVec) {
    const worldPos = localVec.clone().applyMatrix4(globeGroup.matrixWorld);
    const isFront = worldPos.clone().normalize().dot(camera.position.clone().sub(worldPos).normalize()) > 0.12;
    if (!isFront) { el.style.opacity = '0'; return; }
    const proj = worldPos.clone().project(camera);
    el.style.opacity = '1';
    el.style.transform = `translate(${(proj.x * 0.5 + 0.5) * stage.clientWidth}px, ${(-proj.y * 0.5 + 0.5) * stage.clientHeight}px) translate(-50%, -140%)`;
  }

  let flightProgress = 0;
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    if (!document.getElementById('view-voyages').classList.contains('active')) return;
    const delta = Math.min(clock.getDelta(), 0.05);

    if (!isDragging) {
      if (Math.abs(velX) > 0.0001 || Math.abs(velY) > 0.0001) {
        globeGroup.rotation.y += velY;
        globeGroup.rotation.x = Math.max(-1.1, Math.min(1.1, globeGroup.rotation.x + velX));
        velX *= 0.92;
        velY *= 0.92;
      } else if (autoRotate) {
        globeGroup.rotation.y += delta * 0.24;
      }
    }

    flightProgress = (flightProgress + delta * 0.19) % 1;
    const easedT = flightProgress * flightProgress * (3 - 2 * flightProgress);
    const pos = flightCurve.getPointAt(easedT);
    const upNormal = pos.clone().normalize();
    airplane.position.copy(pos).addScaledVector(upNormal, 0.035);
    airplane.up.copy(upNormal);
    airplane.lookAt(airplane.position.clone().add(flightCurve.getTangentAt(easedT).normalize()));

    globeGroup.updateMatrixWorld();
    updatePinLabel(pinTarbesEl, tarbesVec);
    updatePinLabel(pinThailandEl, thailandVec);
    renderer.render(scene, camera);
  }

  function resize() {
    if (!stage.clientWidth || !stage.clientHeight) return;
    camera.aspect = stage.clientWidth / stage.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(stage.clientWidth, stage.clientHeight);
  }
  window.addEventListener('resize', resize);
  globeController = { resize };
  animate();
}

/* ==================== SOUVENIRS EN LIGNE (STOCKAGE CLOUDFLARE R2) ==================== */
const API_SOUVENIRS = `${SERVEUR}/api/souvenirs`;
const CODE_STORAGE = 'journal2bord_code';
const PHOTO_MAX_SIDE = 2000;   // les photos sont réduites à cette taille avant l'envoi
const VIDEO_MAX_MB = 95;       // Cloudflare refuse les envois de plus de 100 Mo

function getSavedCode() {
  try { return localStorage.getItem(CODE_STORAGE) || ''; } catch (_) { return ''; }
}

function saveCode(code) {
  try {
    if (code) localStorage.setItem(CODE_STORAGE, code);
    else localStorage.removeItem(CODE_STORAGE);
  } catch (_) {}
}

function toCloudMemory(s) {
  const url = `${SERVEUR}/fichiers/souvenirs/${s.id}`;
  return {
    cloudId: s.id,
    empreinte: s.empreinte,
    category: s.album,
    year: s.annee,
    type: s.type,
    // #t=0.1 : affiche la première image sur iPhone quand la vidéo n'a pas d'affiche
    src: s.type === 'video' && !s.affiche ? `${url}#t=0.1` : url,
    poster: s.affiche ? `${SERVEUR}/fichiers/affiches/${s.affiche}` : undefined,
    location: s.lieu,
    title: s.titre || 'Souvenir ajouté',
    featured: s.coeur
  };
}

async function loadCloudMemories() {
  const notice = document.getElementById('loadNotice');
  try {
    const res = await fetch(API_SOUVENIRS, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Erreur ${res.status}`);
    const { souvenirs } = await res.json();
    CLOUD_MEMORIES.splice(0, CLOUD_MEMORIES.length, ...souvenirs.map(toCloudMemory).reverse());
    if (notice) notice.hidden = true;
  } catch (err) {
    console.warn('Souvenirs en ligne indisponibles :', err);
    if (notice) notice.textContent = 'Les photos ne se chargent pas. Vérifie ta connexion, puis recharge la page.';
  }
}

/* Message lisible à partir d'une réponse d'erreur du serveur */
function describeError(status, body) {
  if (status === 401) return 'Code secret incorrect.';
  if (status === 404 || status === 405 || status === 501) {
    return 'L’ajout de photos n’est pas activé sur cette adresse du site.';
  }
  try { return JSON.parse(body).erreur || `Erreur ${status}`; } catch (_) { return `Erreur ${status}`; }
}

async function checkCode(code) {
  const res = await fetch(`${SERVEUR}/api/code`, { method: 'POST', headers: { 'X-Code': encodeURIComponent(code) } });
  if (res.status === 204) return;
  const err = new Error(describeError(res.status, await res.text()));
  err.wrongCode = res.status === 401;
  throw err;
}

function sendToCloud(blob, { category, year, featured }, code, onProgress) {
  return new Promise((resolve, reject) => {
    const params = new URLSearchParams({ album: category, annee: year, coeur: featured ? '1' : '0' });
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_SOUVENIRS}?${params}`);
    xhr.setRequestHeader('X-Code', encodeURIComponent(code));
    xhr.setRequestHeader('Content-Type', blob.type);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onload = () => {
      if (xhr.status === 201) resolve(toCloudMemory(JSON.parse(xhr.responseText)));
      else reject(new Error(describeError(xhr.status, xhr.responseText)));
    };
    xhr.onerror = () => reject(new Error('Connexion perdue pendant l’envoi.'));
    xhr.send(blob);
  });
}

/* Supprime un souvenir : en ligne pour tout le monde, ou sur cet appareil seulement */
async function removeMemory(item) {
  const question = item.cloudId
    ? 'Supprimer ce souvenir du site, pour tout le monde ?'
    : 'Supprimer ce souvenir ? Il est enregistré seulement sur cet appareil.';
  if (!window.confirm(question)) return;
  if (item.customId) {
    await deleteCustomMemory(item.customId);
    return;
  }
  const code = getSavedCode() || (window.prompt('Code secret pour supprimer :') || '').trim();
  if (!code) return;
  try {
    const res = await fetch(`${API_SOUVENIRS}/${item.cloudId}`, {
      method: 'DELETE',
      headers: { 'X-Code': encodeURIComponent(code) }
    });
    if (res.status === 401) saveCode('');
    if (res.status !== 204) throw new Error(describeError(res.status, await res.text()));
    saveCode(code);
    CLOUD_MEMORIES.splice(CLOUD_MEMORIES.indexOf(item), 1);
  } catch (err) {
    window.alert(`Suppression impossible. ${err.message}`);
  }
  renderAllAlbums();
}

/* ==================== PRÉPARATION DES FICHIERS AVANT L'ENVOI ==================== */
function getFileKind(file) {
  if (file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|avif|heic|heif)$/i.test(file.name)) return 'image';
  if (/^video\/(mp4|quicktime|webm|x-m4v)$/.test(file.type) || /\.(mp4|mov|m4v|webm)$/i.test(file.name)) return 'video';
  return null;
}

let heicConverter = null;
function loadHeicConverter() {
  heicConverter = heicConverter || new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'vendor/heic-to.js';
    script.onload = () => resolve(HeicTo);
    script.onerror = () => { heicConverter = null; reject(new Error('Convertisseur HEIC indisponible.')); };
    document.head.appendChild(script);
  });
  return heicConverter;
}

async function decodeImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight };
  } catch (_) {
    // Photo iPhone (HEIC) que ce navigateur ne sait pas lire
    const convert = await loadHeicConverter();
    const bitmap = await convert({ blob: file, type: 'bitmap' });
    return { source: bitmap, width: bitmap.width, height: bitmap.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* Convertit en JPEG allégé, ce qui retire aussi la position GPS de la photo */
async function preparePhoto(file) {
  let decoded;
  try {
    decoded = await decodeImage(file);
  } catch (_) {
    throw new Error('Photo illisible.');
  }
  const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(decoded.width, decoded.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(decoded.width * scale);
  canvas.height = Math.round(decoded.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(decoded.source, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86));
  if (!blob) throw new Error('Photo illisible.');
  return blob;
}

/* Les informations d'une vidéo sont au début ou à la fin du fichier : on y cherche
   le format HEVC (iPhone) et on remplace la position GPS par des zéros. */
async function prepareVideo(file) {
  const edge = 4 * 1024 * 1024;
  const cuts = file.size <= edge * 2 ? [[0, file.size]] : [[0, edge], [file.size - edge, file.size]];
  const parts = [];
  let position = 0;
  let hevc = false;
  for (const [start, end] of cuts) {
    const bytes = new Uint8Array(await file.slice(start, end).arrayBuffer());
    const text = new TextDecoder('latin1').decode(bytes);
    hevc = hevc || /hvc1|hev1/.test(text);
    for (const match of text.matchAll(/[+-]\d{2}\.\d{3,6}[+-]\d{3}\.\d{3,6}(?:[+-]\d+(?:\.\d+)?)?\//g)) {
      for (let i = match.index; i < match.index + match[0].length; i++) {
        if (bytes[i] >= 49 && bytes[i] <= 57) bytes[i] = 48;
      }
    }
    if (start > position) parts.push(file.slice(position, start));
    parts.push(bytes);
    position = end;
  }
  const isWebm = file.type === 'video/webm' || /\.webm$/i.test(file.name);
  return { blob: new Blob(parts, { type: isWebm ? 'video/webm' : 'video/mp4' }), hevc };
}

/* ==================== ANCIENS SOUVENIRS ENREGISTRÉS SUR CET APPAREIL ====================
   Avant le stockage en ligne, les ajouts restaient dans le navigateur (IndexedDB).
   On les affiche encore et la fenêtre d'ajout propose de les mettre en ligne. */
const DB_NAME = 'notre_vie_db';
const DB_STORE = 'custom_memories';

function openMemoriesDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB indisponible'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function loadCustomMemories() {
  try {
    const db = await openMemoriesDB();
    const records = await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    CUSTOM_MEMORIES.length = 0;
    records
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
      .forEach((rec) => {
        CUSTOM_MEMORIES.push({
          customId: rec.id,
          file: rec.blob,
          category: rec.category,
          year: Number(rec.year) || CATEGORY_DEFAULT_YEAR[rec.category] || 2026,
          type: rec.type,
          src: URL.createObjectURL(rec.blob),
          title: rec.title || 'Souvenir ajouté',
          featured: Boolean(rec.featured)
        });
      });
  } catch (err) {
    console.warn('Chargement des souvenirs locaux impossible :', err);
  }
}

async function deleteCustomMemory(customId) {
  try {
    const db = await openMemoriesDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).delete(customId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    const idx = CUSTOM_MEMORIES.findIndex((m) => m.customId === customId);
    if (idx !== -1) {
      URL.revokeObjectURL(CUSTOM_MEMORIES[idx].src);
      CUSTOM_MEMORIES.splice(idx, 1);
    }
    renderAllAlbums();
  } catch (err) {
    console.warn('Suppression impossible :', err);
  }
}

/* ==================== FENÊTRE D'AJOUT ==================== */
(function initUploadSystem() {
  const modal = document.getElementById('uploadModal');
  const form = document.getElementById('uploadForm');
  const destPicker = document.getElementById('uploadDestPicker');
  const yearSelect = document.getElementById('uploadYearSelect');
  const featuredCheck = document.getElementById('uploadFeaturedCheck');
  const dropzone = document.getElementById('uploadDropzone');
  const fileInput = document.getElementById('uploadFileInput');
  const previewGrid = document.getElementById('uploadPreviewGrid');
  const submitBtn = document.getElementById('uploadSubmitBtn');
  const statusEl = document.getElementById('uploadStatus');
  const codeField = document.getElementById('uploadCodeField');
  const codeInput = document.getElementById('uploadCodeInput');
  const rescueBox = document.getElementById('uploadRescue');
  const rescueText = document.getElementById('uploadRescueText');
  if (!modal || !form) return;

  let selectedDest = 'albanie';
  let queue = [];      // { file, kind, local? } — local : ancien souvenir de cet appareil
  let sending = false;

  // L'ancien système gardait un jeton GitHub dans le navigateur : il ne sert plus
  try { localStorage.removeItem('notre_vie_gh_token'); } catch (_) {}

  function showStatus(message) {
    statusEl.textContent = message;
    statusEl.hidden = !message;
  }

  function setDestination(dest) {
    selectedDest = dest;
    destPicker.querySelectorAll('.dest-pick-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.dest === dest);
    });
    yearSelect.value = String(CATEGORY_DEFAULT_YEAR[dest] || 2026);
  }

  function refreshForm() {
    codeField.hidden = Boolean(getSavedCode());
    submitBtn.disabled = sending || !queue.length;
    const waiting = CUSTOM_MEMORIES.filter((m) => !queue.some((q) => q.local === m)).length;
    rescueBox.hidden = sending || waiting === 0;
    rescueText.textContent = waiting > 1
      ? `${waiting} souvenirs sont enregistrés seulement sur cet appareil.`
      : 'Un souvenir est enregistré seulement sur cet appareil.';
  }

  function renderPreviews() {
    previewGrid.innerHTML = '';
    previewGrid.hidden = !queue.length;
    queue.forEach((entry) => {
      const item = document.createElement('div');
      item.className = 'upload-preview-item';
      const url = URL.createObjectURL(entry.file);
      const media = document.createElement(entry.kind === 'video' ? 'video' : 'img');
      if (entry.kind === 'video') {
        media.muted = true;
        media.preload = 'metadata';
      } else {
        media.alt = entry.file.name || 'Photo';
        media.onload = () => URL.revokeObjectURL(url);
      }
      media.onerror = () => {
        // Aperçu impossible (photo HEIC hors iPhone) : la conversion se fait à l'envoi
        URL.revokeObjectURL(url);
        const name = document.createElement('span');
        name.className = 'upload-preview-name';
        name.textContent = entry.file.name || 'Fichier';
        media.replaceWith(name);
      };
      media.src = url;
      item.appendChild(media);

      if (!sending) {
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'upload-preview-remove';
        removeBtn.textContent = '✕';
        removeBtn.setAttribute('aria-label', 'Retirer ce fichier');
        removeBtn.addEventListener('click', () => {
          queue = queue.filter((q) => q !== entry);
          renderPreviews();
        });
        item.appendChild(removeBtn);
      }
      previewGrid.appendChild(item);
    });
    refreshForm();
  }

  function addFiles(fileList) {
    if (sending) return;
    const refused = [];
    Array.from(fileList || []).forEach((file) => {
      const kind = getFileKind(file);
      if (!kind) refused.push(`${file.name} : format non pris en charge.`);
      else if (kind === 'video' && file.size > VIDEO_MAX_MB * 1024 * 1024) {
        refused.push(`${file.name} : vidéo trop lourde (${VIDEO_MAX_MB} Mo maximum).`);
      } else queue.push({ file, kind });
    });
    showStatus(refused.join('\n'));
    renderPreviews();
  }

  function openModal(presetDest) {
    if (!sending) {
      const activeView = document.querySelector('.view.active');
      const wanted = presetDest || (activeView ? activeView.dataset.view : '');
      setDestination(CATEGORY_LABELS[wanted] ? wanted : 'albanie');
      showStatus('');
      refreshForm();
    }
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    if (sending) return; // l'envoi en cours reste visible
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  document.getElementById('openUploadBtn').addEventListener('click', () => openModal());
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open-upload]');
    if (trigger) openModal(trigger.dataset.openUpload);
  });
  document.getElementById('uploadCloseBtn').addEventListener('click', closeModal);
  document.getElementById('uploadCancelBtn').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  destPicker.addEventListener('click', (e) => {
    const btn = e.target.closest('.dest-pick-btn');
    if (btn) setDestination(btn.dataset.dest);
  });

  document.getElementById('uploadRescueBtn').addEventListener('click', () => {
    CUSTOM_MEMORIES.forEach((m) => {
      if (!queue.some((q) => q.local === m)) queue.push({ file: m.file, kind: m.type, local: m });
    });
    showStatus('Ils garderont leur album et leur année. Garde cette page ouverte pendant l’envoi.');
    renderPreviews();
  });

  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener('change', () => {
    addFiles(fileInput.files);
    fileInput.value = '';
  });
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((evt) => {
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.toggle('dragover', evt === 'dragenter' || evt === 'dragover');
    });
  });
  dropzone.addEventListener('drop', (e) => addFiles(e.dataTransfer ? e.dataTransfer.files : []));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending || !queue.length) return;
    const code = getSavedCode() || codeInput.value.trim();
    if (!code) {
      showStatus('Entre le code secret pour ajouter des souvenirs.');
      codeInput.focus();
      return;
    }

    const choice = {
      category: selectedDest,
      year: Number(yearSelect.value) || CATEGORY_DEFAULT_YEAR[selectedDest],
      featured: featuredCheck.checked
    };
    sending = true;
    showStatus('Vérification du code…');
    renderPreviews();

    const added = [];
    const failures = [];
    let hevcCount = 0;
    try {
      await checkCode(code);
      saveCode(code);
      codeInput.value = '';

      const entries = [...queue];
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const label = `Envoi ${i + 1} sur ${entries.length}`;
        showStatus(`${label}… Garde cette page ouverte.`);
        try {
          let blob;
          if (entry.kind === 'image') {
            blob = await preparePhoto(entry.file);
          } else {
            const video = await prepareVideo(entry.file);
            blob = video.blob;
            if (video.hevc) hevcCount += 1;
          }
          const memory = await sendToCloud(blob, entry.local || choice, code, (percent) => {
            showStatus(`${label} (${percent} %). Garde cette page ouverte.`);
          });
          CLOUD_MEMORIES.unshift(memory);
          added.push(memory);
          queue = queue.filter((q) => q !== entry); // un nouvel essai ne renverra que les échecs
          if (entry.local) await deleteCustomMemory(entry.local.customId);
        } catch (err) {
          failures.push(`${entry.file.name || 'Fichier'} : ${err.message}`);
        }
      }
    } catch (err) {
      if (err.wrongCode) saveCode('');
      failures.push(err instanceof TypeError ? 'Connexion impossible. Vérifie ton réseau.' : err.message);
    }

    sending = false;
    renderAllAlbums();
    renderPreviews();
    const hevcNote = hevcCount
      ? 'Vidéo ajoutée au format iPhone (HEVC) : elle peut rester noire sur certains ordinateurs et téléphones Android. '
        + 'Pour l’éviter la prochaine fois, sur l’iPhone : Réglages > Appareil photo > Formats > Le plus compatible.'
      : '';
    if (failures.length) {
      const summary = added.length ? `${added.length} ajouté${added.length > 1 ? 's' : ''}, mais il reste un problème :\n` : '';
      showStatus(summary + failures.join('\n'));
      return;
    }
    featuredCheck.checked = false;
    if (hevcNote) {
      showStatus(hevcNote);
      return;
    }
    closeModal();
    switchView(added[0].category);
  });
})();

// Initialisation
resetYearSelection();
Promise.all([loadCloudMemories(), loadCustomMemories()]).then(renderAllAlbums);

const initialHash = window.location.hash.replace('#', '');
if (['accueil', 'albanie', 'majorque', 'paris', 'lifestyle', 'annees', 'voyages'].includes(initialHash)) {
  switchView(initialHash, false);
}

// Enregistrement du Service Worker pour installation sur iPhone et Android
if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
