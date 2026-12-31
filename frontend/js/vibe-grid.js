const typeTabs = document.querySelector('#type-tabs');
const searchInput = document.querySelector('#search-input');
const auraButtons = document.querySelector('#aura-buttons');
const loadingMessage = document.querySelector('#loading-message');
const errorBox = document.querySelector('#error-box');
const errorMessage = document.querySelector('#error-message');
const retryButton = document.querySelector('#retry-button');
const resultCount = document.querySelector('#result-count');
const mediaGrid = document.querySelector('#media-grid');
const actionFeedback = document.querySelector('#action-feedback');

const MEDIA_TYPES = {
  all: { label: 'Semua' },
  anime: { label: 'Anime' },
  manga: { label: 'Manga' },
  manhwa: { label: 'Manhwa' },
  light_novel: { label: 'Light Novel' },
};

const TYPE_ALIASES = {
  lightnovel: 'light_novel',
  drama: 'all',
};

const rawType = new URLSearchParams(window.location.search).get('type');
const mappedType = TYPE_ALIASES[rawType] || rawType;
let currentType = Object.hasOwn(MEDIA_TYPES, mappedType) ? mappedType : 'all';

let allMedia = [];
let savedCollectionIds = new Set();
let keyword = '';
let activeAura = 'all';

const hasAnyGenre = (item, wantedGenres) => {
  if (!item.genre) return false;
  const itemGenre = item.genre.toLowerCase();
  return wantedGenres.some((g) => itemGenre.includes(g.toLowerCase()));
};

const AURAS = {
  all: {
    label: 'Semua',
    test: () => true,
  },
  energy: {
    label: 'High Energy',
    test: (item) => hasAnyGenre(item, ['Action', 'Adventure', 'Fantasy', 'Sports', 'Sci-Fi']),
  },
  melancholy: {
    label: 'Melancholy',
    test: (item) => hasAnyGenre(item, ['Drama', 'Romance', 'Psychological', 'Slice of Life']),
  },
  classic: {
    label: 'Klasik (< 2015)',
    test: (item) => item.year && Number(item.year) < 2015,
  },
};

const AURA_BASE = 'px-5 py-2 rounded-full text-sm border transition-colors ';
const AURA_ACTIVE = 'bg-flip-yellow text-flip-dark border-flip-yellow font-bold';
const AURA_INACTIVE = 'border-white/30 hover:bg-white/10';

const TAB_BASE = 'px-5 py-2 rounded-full text-sm transition-colors ';
const TAB_ACTIVE = 'bg-flip-yellow text-flip-dark font-bold';
const TAB_INACTIVE = 'bg-white/10 hover:bg-white/20';

function formatTypeLabel(type) {
  return MEDIA_TYPES[type]?.label || type || '-';
}

function showFeedback(message, isError = false) {
  actionFeedback.textContent = message;
  actionFeedback.className = isError
    ? 'max-w-xl mx-auto mb-6 rounded-2xl px-4 py-3 text-sm border text-center bg-red-500/20 border-red-400/50 text-red-200'
    : 'max-w-xl mx-auto mb-6 rounded-2xl px-4 py-3 text-sm border text-center bg-emerald-500/20 border-emerald-400/50 text-emerald-200';
}

const createThumbnailHTML = (item) => {
  if (item.thumbnail_url) {
    return `<img src="${escapeHTML(item.thumbnail_url)}" alt="${escapeHTML(item.title)}" loading="lazy"
                 class="w-full aspect-[2/3] object-cover">`;
  }
  return `
    <div class="w-full aspect-[2/3] bg-gradient-to-br from-flip-indigo to-flip-teal flex flex-col items-center justify-center p-4 text-center">
      <span class="text-flip-yellow font-bold text-lg mb-1">${escapeHTML(formatTypeLabel(item.type))}</span>
      <span class="text-xs text-white/70 line-clamp-2">${escapeHTML(item.title)}</span>
    </div>
  `;
};

const createCard = (item) => {
  const isSaved = savedCollectionIds.has(Number(item.id));
  const detailUrl = `media-detail.html?id=${encodeURIComponent(item.id)}`;
  const btnText = isSaved ? 'Tersimpan ✓' : '+ Koleksi';
  const btnClass = isSaved
    ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200 hover:bg-red-500/25 hover:border-red-400/50 hover:text-red-200'
    : 'bg-flip-yellow/15 border-flip-yellow/40 text-flip-yellow hover:bg-flip-yellow hover:text-flip-dark';

  return `
    <article class="bg-white/5 border border-white/10 rounded-2xl overflow-hidden flex flex-col transition-transform duration-300 hover:scale-[1.03]">
      <a href="${detailUrl}" class="relative block">
        ${createThumbnailHTML(item)}
        <span class="absolute top-2 right-2 bg-flip-dark/85 text-flip-yellow text-xs font-bold px-2.5 py-1 rounded-full">
          ${escapeHTML(formatTypeLabel(item.type))}
        </span>
      </a>
      <div class="p-3 flex-1 flex flex-col justify-between gap-3">
        <div>
          <h3 class="font-bold text-sm line-clamp-2">
            <a href="${detailUrl}" class="hover:text-flip-yellow transition-colors">${escapeHTML(item.title)}</a>
          </h3>
          <p class="text-xs text-gray-300 mt-1">
            ${escapeHTML(item.genre || 'Umum')} · ${escapeHTML(item.year || '-')}
          </p>
          ${item.creator?.name ? `<p class="text-[11px] text-white/60 mt-1">Oleh ${escapeHTML(item.creator.name)}</p>` : ''}
        </div>
        <button type="button" data-collection-id="${item.id}"
                class="w-full py-1.5 px-3 rounded-full text-xs font-semibold border transition-colors ${btnClass}">
          ${btnText}
        </button>
      </div>
    </article>
  `;
};

const renderGrid = (items) => {
  if (items.length === 0) {
    mediaGrid.innerHTML = `
      <p class="col-span-full text-center text-gray-300 py-10">
        Tidak ada judul yang cocok. Coba kata kunci atau Aura lain.
      </p>`;
    return;
  }

  mediaGrid.innerHTML = items.map(createCard).join('');
};

const renderTypeTabs = () => {
  typeTabs.innerHTML = Object.entries(MEDIA_TYPES)
    .map(([key, media]) => {
      const style = key === currentType ? TAB_ACTIVE : TAB_INACTIVE;
      return `<button type="button" data-type="${key}" class="${TAB_BASE}${style}">${media.label}</button>`;
    })
    .join('');
};

const renderAuraButtons = () => {
  auraButtons.innerHTML = Object.entries(AURAS)
    .map(([key, aura]) => `<button type="button" data-aura="${key}">${aura.label}</button>`)
    .join('');

  updateAuraButtons();
};

const updateAuraButtons = () => {
  auraButtons.querySelectorAll('button').forEach((button) => {
    const style = button.dataset.aura === activeAura ? AURA_ACTIVE : AURA_INACTIVE;
    button.className = AURA_BASE + style;
  });
};

const applyFilters = () => {
  const filteredMedia = allMedia.filter((item) => {
    const matchType = currentType === 'all' || item.type === currentType;
    const matchSearch = item.title.toLowerCase().includes(keyword);
    const matchAura = AURAS[activeAura].test(item);
    return matchType && matchSearch && matchAura;
  });

  renderGrid(filteredMedia);
  resultCount.textContent = `Menampilkan ${filteredMedia.length} dari ${allMedia.length} judul`;
};

const setLoading = (isLoading) => {
  loadingMessage.classList.toggle('hidden', !isLoading);
};

const showError = (message) => {
  errorMessage.textContent = message;
  errorBox.classList.remove('hidden');
};

const hideError = () => {
  errorBox.classList.add('hidden');
};

async function loadUserCollectionIds() {
  if (!isLoggedIn()) {
    savedCollectionIds = new Set();
    return;
  }
  try {
    const result = await apiFetch('/collection');
    const items = result.data?.media || [];
    savedCollectionIds = new Set(items.map((m) => Number(m.id)));
  } catch (error) {
    savedCollectionIds = new Set();
  }
}

const loadMedia = async () => {
  setLoading(true);
  hideError();
  mediaGrid.innerHTML = '';
  resultCount.textContent = '';

  try {
    const [mediaRes] = await Promise.all([
      apiFetch('/media'),
      loadUserCollectionIds(),
    ]);
    allMedia = mediaRes.data || [];
    applyFilters();
  } catch (error) {
    console.error(error);
    showError(error.message || 'Data gagal dimuat. Pastikan server backend berjalan, lalu coba lagi.');
  } finally {
    setLoading(false);
  }
};

async function handleCollectionToggle(button) {
  const mediaId = Number(button.dataset.collectionId);
  if (!mediaId) return;

  if (!isLoggedIn()) {
    sessionStorage.setItem('auth_notice', 'Silakan login terlebih dahulu untuk menyimpan koleksi.');
    window.location.href = 'login.html';
    return;
  }

  const isSaved = savedCollectionIds.has(mediaId);
  button.disabled = true;
  button.textContent = 'Memproses...';

  try {
    if (isSaved) {
      await apiFetch(`/collection/${mediaId}`, { method: 'DELETE' });
      savedCollectionIds.delete(mediaId);
      showFeedback('Konten dihapus dari koleksi kamu.');
    } else {
      await apiFetch('/collection', {
        method: 'POST',
        body: JSON.stringify({ media_id: mediaId }),
      });
      savedCollectionIds.add(mediaId);
      showFeedback('Konten ditambahkan ke koleksi kamu.');
    }
    applyFilters();
  } catch (error) {
    showFeedback(error.message || 'Gagal memperbarui koleksi.', true);
    applyFilters();
  }
}

typeTabs.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-type]');
  if (!button) return;
  currentType = button.dataset.type;
  renderTypeTabs();
  applyFilters();
});

searchInput.addEventListener('input', () => {
  keyword = searchInput.value.trim().toLowerCase();
  applyFilters();
});

auraButtons.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  activeAura = button.dataset.aura;
  updateAuraButtons();
  applyFilters();
});

mediaGrid.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-collection-id]');
  if (!button) return;
  handleCollectionToggle(button);
});

retryButton.addEventListener('click', loadMedia);

renderNavigation();
renderTypeTabs();
renderAuraButtons();
loadMedia();
