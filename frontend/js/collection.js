if (!isLoggedIn()) {
  sessionStorage.setItem('auth_notice', 'Silakan login terlebih dahulu untuk melihat koleksimu.');
  window.location.replace('login.html');
}

const loadingEl = document.querySelector('#collection-loading');
const errorBox = document.querySelector('#collection-error-box');
const errorMsg = document.querySelector('#collection-error-message');
const retryBtn = document.querySelector('#collection-retry-btn');
const feedbackEl = document.querySelector('#collection-feedback');
const gridEl = document.querySelector('#collection-grid');

const TYPE_LABELS = {
  anime: 'Anime',
  manga: 'Manga',
  manhwa: 'Manhwa',
  light_novel: 'Light Novel',
};

function showFeedback(message, isError = false) {
  feedbackEl.textContent = message;
  feedbackEl.className = isError
    ? 'max-w-xl mx-auto mb-6 rounded-2xl px-4 py-3 text-sm border text-center bg-red-500/20 border-red-400/50 text-red-200'
    : 'max-w-xl mx-auto mb-6 rounded-2xl px-4 py-3 text-sm border text-center bg-emerald-500/20 border-emerald-400/50 text-emerald-200';
}

function renderCollection(items) {
  if (items.length === 0) {
    gridEl.innerHTML = `
      <div class="col-span-full text-center py-12 bg-white/5 border border-white/10 rounded-3xl p-8">
        <p class="text-gray-300 mb-4">Koleksimu masih kosong.</p>
        <a href="vibe-grid.html"
           class="inline-block bg-flip-yellow text-flip-dark font-bold px-6 py-2.5 rounded-full hover:bg-white">
          Jelajahi Vibe Grid
        </a>
      </div>
    `;
    return;
  }

  gridEl.innerHTML = items
    .map((item) => {
      const thumbHTML = item.thumbnail_url
        ? `<img src="${escapeHTML(item.thumbnail_url)}" alt="${escapeHTML(item.title)}" loading="lazy"
                class="w-full aspect-[2/3] object-cover">`
        : `<div class="w-full aspect-[2/3] bg-gradient-to-br from-flip-indigo to-flip-teal flex flex-col items-center justify-center p-4 text-center">
             <span class="text-flip-yellow font-bold text-lg mb-1">${escapeHTML(TYPE_LABELS[item.type] || item.type)}</span>
             <span class="text-xs text-white/70 line-clamp-2">${escapeHTML(item.title)}</span>
           </div>`;

      const detailUrl = `media-detail.html?id=${encodeURIComponent(item.id)}`;

      return `
        <article class="bg-white/5 border border-white/10 rounded-2xl overflow-hidden flex flex-col">
          <a href="${detailUrl}" class="relative block">
            ${thumbHTML}
            <span class="absolute top-2 right-2 bg-flip-dark/85 text-flip-yellow text-xs font-bold px-2.5 py-1 rounded-full">
              ${escapeHTML(TYPE_LABELS[item.type] || item.type)}
            </span>
          </a>
          <div class="p-3 flex-1 flex flex-col justify-between gap-3">
            <div>
              <h3 class="font-bold text-sm line-clamp-2">
                <a href="${detailUrl}" class="hover:text-flip-yellow transition-colors">${escapeHTML(item.title)}</a>
              </h3>
              <p class="text-xs text-gray-300 mt-1">${escapeHTML(item.genre || 'Umum')} · ${escapeHTML(item.year || '-')}</p>
            </div>
            <button type="button" data-remove-id="${item.id}"
                    class="w-full py-1.5 px-3 rounded-full text-xs font-semibold border border-red-400/50 text-red-200 hover:bg-red-500/25 transition-colors">
              Hapus dari Koleksi
            </button>
          </div>
        </article>
      `;
    })
    .join('');
}

async function loadCollection() {
  loadingEl.classList.remove('hidden');
  errorBox.classList.add('hidden');
  gridEl.innerHTML = '';

  try {
    const result = await apiFetch('/collection');
    const items = result.data?.media || [];
    renderCollection(items);
  } catch (error) {
    errorMsg.textContent = error.message || 'Gagal memuat koleksi.';
    errorBox.classList.remove('hidden');
  } finally {
    loadingEl.classList.add('hidden');
  }
}

gridEl.addEventListener('click', async (event) => {
  const btn = event.target.closest('button[data-remove-id]');
  if (!btn) return;

  const mediaId = btn.dataset.removeId;
  btn.disabled = true;
  btn.textContent = 'Menghapus...';

  try {
    await apiFetch(`/collection/${mediaId}`, { method: 'DELETE' });
    showFeedback('Konten dihapus dari koleksi.');
    await loadCollection();
  } catch (error) {
    showFeedback(error.message || 'Gagal menghapus dari koleksi.', true);
    btn.disabled = false;
    btn.textContent = 'Hapus dari Koleksi';
  }
});

retryBtn.addEventListener('click', loadCollection);

renderNavigation();
loadCollection();
