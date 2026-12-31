const loadingEl = document.querySelector('#detail-loading');
const errorBox = document.querySelector('#detail-error-box');
const errorMsg = document.querySelector('#detail-error-message');
const retryBtn = document.querySelector('#detail-retry-btn');
const feedbackEl = document.querySelector('#detail-feedback');
const contentEl = document.querySelector('#detail-content');
const thumbnailEl = document.querySelector('#detail-thumbnail');
const typeEl = document.querySelector('#detail-type');
const yearEl = document.querySelector('#detail-year');
const titleEl = document.querySelector('#detail-title');
const genreEl = document.querySelector('#detail-genre');
const creatorRowEl = document.querySelector('#detail-creator-row');
const creatorEl = document.querySelector('#detail-creator');
const collectionBtn = document.querySelector('#detail-collection-btn');
const visitStatusEl = document.querySelector('#visit-status');
const historyShortcutEl = document.querySelector('#history-shortcut');

const TYPE_LABELS = {
  anime: 'Anime',
  manga: 'Manga',
  manhwa: 'Manhwa',
  light_novel: 'Light Novel',
};

const mediaId = new URLSearchParams(window.location.search).get('id');
let currentMedia = null;
let isSavedInCollection = false;

function formatTypeLabel(type) {
  return TYPE_LABELS[type] || type || '-';
}

function showFeedback(message, isError = false) {
  feedbackEl.textContent = message;
  feedbackEl.className = isError
    ? 'mb-6 rounded-2xl px-4 py-3 text-sm border text-center bg-red-500/20 border-red-400/50 text-red-200'
    : 'mb-6 rounded-2xl px-4 py-3 text-sm border text-center bg-emerald-500/20 border-emerald-400/50 text-emerald-200';
}

function updateCollectionButton() {
  collectionBtn.disabled = false;
  if (isSavedInCollection) {
    collectionBtn.textContent = 'Tersimpan di Koleksi ✓';
    collectionBtn.className =
      'px-6 py-2.5 rounded-full text-sm font-semibold border transition-colors bg-emerald-500/25 border-emerald-400/50 text-emerald-200 hover:bg-red-500/25 hover:border-red-400/50 hover:text-red-200';
  } else {
    collectionBtn.textContent = '+ Tambah ke Koleksi';
    collectionBtn.className =
      'px-6 py-2.5 rounded-full text-sm font-semibold border transition-colors bg-flip-yellow/15 border-flip-yellow/40 text-flip-yellow hover:bg-flip-yellow hover:text-flip-dark';
  }
}

function renderMediaDetail(item) {
  document.title = `${item.title} - FlipPlay`;

  if (item.thumbnail_url) {
    thumbnailEl.innerHTML = `<img src="${escapeHTML(item.thumbnail_url)}" alt="${escapeHTML(item.title)}" class="w-full aspect-[2/3] object-cover">`;
  } else {
    thumbnailEl.innerHTML = `
      <div class="w-full aspect-[2/3] bg-gradient-to-br from-flip-indigo to-flip-teal flex flex-col items-center justify-center p-6 text-center">
        <span class="text-flip-yellow font-bold text-xl mb-2">${escapeHTML(formatTypeLabel(item.type))}</span>
        <span class="text-sm text-white/80">${escapeHTML(item.title)}</span>
      </div>
    `;
  }

  typeEl.textContent = formatTypeLabel(item.type);
  yearEl.textContent = item.year || '-';
  titleEl.textContent = item.title || '-';
  genreEl.textContent = item.genre || 'Umum';

  if (item.creator?.name) {
    creatorEl.textContent = item.creator.name;
    creatorRowEl.classList.remove('hidden');
  } else {
    creatorRowEl.classList.add('hidden');
  }

  updateCollectionButton();
  contentEl.classList.remove('hidden');
}

async function checkCollectionStatus(id) {
  if (!isLoggedIn()) {
    isSavedInCollection = false;
    return;
  }

  try {
    const result = await apiFetch('/collection');
    const items = result.data?.media || [];
    isSavedInCollection = items.some((m) => Number(m.id) === Number(id));
  } catch (error) {
    isSavedInCollection = false;
  }
}

async function recordVisitAutomatically(id) {
  if (!isLoggedIn()) return;

  try {
    await apiFetch('/history', {
      method: 'POST',
      body: JSON.stringify({ media_id: Number(id) }),
    });
    visitStatusEl.textContent = 'Kunjungan tercatat otomatis ke riwayatmu.';
    visitStatusEl.classList.remove('hidden');
  } catch (error) {
    // Silent fail agar tidak mengganggu pengalaman membaca detail media
  }
}

async function loadMediaDetail() {
  if (!mediaId || Number.isNaN(Number(mediaId))) {
    errorMsg.textContent = 'ID media tidak valid.';
    errorBox.classList.remove('hidden');
    return;
  }

  loadingEl.classList.remove('hidden');
  errorBox.classList.add('hidden');
  contentEl.classList.add('hidden');

  try {
    const [mediaRes] = await Promise.all([
      apiFetch(`/media/${encodeURIComponent(mediaId)}`),
      checkCollectionStatus(mediaId),
    ]);

    currentMedia = mediaRes.data;
    renderMediaDetail(currentMedia);

    // Otomatis mencatat kunjungan setelah halaman detail media berhasil dimuat
    recordVisitAutomatically(currentMedia.id);
  } catch (error) {
    errorMsg.textContent = error.message || 'Gagal memuat detail media.';
    errorBox.classList.remove('hidden');
  } finally {
    loadingEl.classList.add('hidden');
  }
}

collectionBtn.addEventListener('click', async () => {
  if (!currentMedia) return;

  if (!isLoggedIn()) {
    sessionStorage.setItem('auth_notice', 'Silakan login terlebih dahulu untuk menyimpan koleksi.');
    window.location.href = 'login.html';
    return;
  }

  collectionBtn.disabled = true;
  collectionBtn.textContent = 'Memproses...';

  try {
    if (isSavedInCollection) {
      await apiFetch(`/collection/${currentMedia.id}`, { method: 'DELETE' });
      isSavedInCollection = false;
      showFeedback('Konten dihapus dari koleksi kamu.');
    } else {
      await apiFetch('/collection', {
        method: 'POST',
        body: JSON.stringify({ media_id: currentMedia.id }),
      });
      isSavedInCollection = true;
      showFeedback('Konten ditambahkan ke koleksi kamu.');
    }
  } catch (error) {
    showFeedback(error.message || 'Gagal memperbarui koleksi.', true);
  } finally {
    updateCollectionButton();
  }
});

retryBtn.addEventListener('click', loadMediaDetail);

renderNavigation();
if (isLoggedIn() && historyShortcutEl) {
  historyShortcutEl.classList.remove('hidden');
}
loadMediaDetail();
