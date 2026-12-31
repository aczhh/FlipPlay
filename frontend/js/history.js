if (!isLoggedIn()) {
  sessionStorage.setItem('auth_notice', 'Silakan login terlebih dahulu untuk melihat riwayat kunjungan.');
  window.location.replace('login.html');
}

const loadingEl = document.querySelector('#history-loading');
const errorBox = document.querySelector('#history-error-box');
const errorMsg = document.querySelector('#history-error-message');
const retryBtn = document.querySelector('#history-retry-btn');
const feedbackEl = document.querySelector('#history-feedback');
const listEl = document.querySelector('#history-list');
const actionsBarEl = document.querySelector('#history-actions-bar');
const countEl = document.querySelector('#history-count');
const clearBtn = document.querySelector('#clear-history-btn');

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

function formatVisitedAt(isoString) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function renderHistory(items) {
  if (items.length === 0) {
    actionsBarEl.classList.add('hidden');
    listEl.innerHTML = `
      <div class="col-span-full text-center py-12 bg-white/5 border border-white/10 rounded-3xl p-8">
        <p class="text-gray-300 mb-4">Belum ada riwayat kunjungan media.</p>
        <a href="vibe-grid.html"
           class="inline-block bg-flip-yellow text-flip-dark font-bold px-6 py-2.5 rounded-full hover:bg-white">
          Jelajahi Vibe Grid
        </a>
      </div>
    `;
    return;
  }

  actionsBarEl.classList.remove('hidden');
  countEl.textContent = `Menampilkan ${items.length} media yang pernah dikunjungi`;

  listEl.innerHTML = items
    .map((entry) => {
      const item = entry.media;
      if (!item) return '';

      const typeLabel = TYPE_LABELS[item.type] || item.type || '-';
      const detailUrl = `media-detail.html?id=${encodeURIComponent(item.id)}`;
      const thumbHTML = item.thumbnail_url
        ? `<img src="${escapeHTML(item.thumbnail_url)}" alt="${escapeHTML(item.title)}" loading="lazy"
                class="w-24 h-36 object-cover rounded-xl shrink-0">`
        : `<div class="w-24 h-36 rounded-xl shrink-0 bg-gradient-to-br from-flip-indigo to-flip-teal flex flex-col items-center justify-center p-2 text-center">
             <span class="text-flip-yellow font-bold text-xs">${escapeHTML(typeLabel)}</span>
           </div>`;

      return `
        <article class="bg-white/5 border border-white/10 rounded-2xl p-4 flex gap-4 items-start">
          <a href="${detailUrl}" class="shrink-0 hover:opacity-90 transition-opacity">
            ${thumbHTML}
          </a>
          <div class="flex-1 min-w-0 flex flex-col justify-between h-full gap-3">
            <div>
              <span class="inline-block bg-flip-dark/85 text-flip-yellow text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1.5">
                ${escapeHTML(typeLabel)}
              </span>
              <h3 class="font-bold text-sm line-clamp-2">
                <a href="${detailUrl}" class="hover:text-flip-yellow transition-colors">
                  ${escapeHTML(item.title)}
                </a>
              </h3>
              <p class="text-xs text-gray-300 mt-1">${escapeHTML(item.genre || 'Umum')} · ${escapeHTML(item.year || '-')}</p>
              <p class="text-[11px] text-flip-yellow/90 mt-2">
                Terakhir dikunjungi: ${escapeHTML(formatVisitedAt(entry.visited_at))}
              </p>
            </div>
            <div class="flex items-center gap-2">
              <a href="${detailUrl}"
                 class="flex-1 text-center py-1.5 px-3 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 transition-colors">
                Buka Detail
              </a>
              <button type="button" data-remove-media-id="${item.id}"
                      class="py-1.5 px-3 rounded-full text-xs font-semibold border border-red-400/50 text-red-200 hover:bg-red-500/25 transition-colors">
                Hapus
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

async function loadHistory() {
  loadingEl.classList.remove('hidden');
  errorBox.classList.add('hidden');
  listEl.innerHTML = '';

  try {
    const result = await apiFetch('/history');
    const items = result.data || [];
    renderHistory(items);
  } catch (error) {
    errorMsg.textContent = error.message || 'Gagal memuat riwayat kunjungan.';
    errorBox.classList.remove('hidden');
  } finally {
    loadingEl.classList.add('hidden');
  }
}

listEl.addEventListener('click', async (event) => {
  const btn = event.target.closest('button[data-remove-media-id]');
  if (!btn) return;

  const mediaId = btn.dataset.removeMediaId;
  btn.disabled = true;
  btn.textContent = 'Menghapus...';

  try {
    await apiFetch(`/history/${mediaId}`, { method: 'DELETE' });
    showFeedback('Media dihapus dari riwayat kunjungan.');
    await loadHistory();
  } catch (error) {
    showFeedback(error.message || 'Gagal menghapus riwayat kunjungan.', true);
    btn.disabled = false;
    btn.textContent = 'Hapus';
  }
});

clearBtn.addEventListener('click', async () => {
  clearBtn.disabled = true;
  clearBtn.textContent = 'Menghapus...';

  try {
    await apiFetch('/history', { method: 'DELETE' });
    showFeedback('Seluruh riwayat kunjungan berhasil dihapus.');
    await loadHistory();
  } catch (error) {
    showFeedback(error.message || 'Gagal menghapus seluruh riwayat.', true);
  } finally {
    clearBtn.disabled = false;
    clearBtn.textContent = 'Hapus Semua Riwayat';
  }
});

retryBtn.addEventListener('click', loadHistory);

renderNavigation();
loadHistory();
