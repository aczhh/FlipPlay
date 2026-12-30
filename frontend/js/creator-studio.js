// Route Guard: hanya boleh diakses oleh user yang sudah login dengan role "creator"
if (!isLoggedIn() || getUserRole() !== 'creator') {
  sessionStorage.setItem(
    'auth_notice',
    'Akses ditolak. Halaman Creator Studio hanya untuk akun dengan role creator.'
  );
  window.location.replace('login.html?reason=unauthorized');
}

const mediaForm = document.querySelector('#media-form');
const formTitleEl = document.querySelector('#form-title');
const submitBtn = document.querySelector('#submit-btn');
const cancelEditBtn = document.querySelector('#cancel-edit-btn');
const thumbnailInput = document.querySelector('#thumbnail');
const thumbnailPreviewBox = document.querySelector('#thumbnail-preview-box');
const thumbnailPreview = document.querySelector('#thumbnail-preview');

const studioFeedback = document.querySelector('#studio-feedback');
const studioLoading = document.querySelector('#studio-loading');
const studioErrorBox = document.querySelector('#studio-error-box');
const studioErrorMsg = document.querySelector('#studio-error-message');
const studioRetryBtn = document.querySelector('#studio-retry-btn');
const creatorCountEl = document.querySelector('#creator-count');
const creatorMediaList = document.querySelector('#creator-media-list');

const TYPE_LABELS = {
  anime: 'Anime',
  manga: 'Manga',
  manhwa: 'Manhwa',
  light_novel: 'Light Novel',
};

let creatorMediaItems = [];
let editingMediaId = null;

function showStudioFeedback(message, isError = false) {
  studioFeedback.textContent = message;
  studioFeedback.className = isError
    ? 'max-w-3xl mx-auto rounded-2xl px-4 py-3 text-sm border bg-red-500/20 border-red-400/50 text-red-200'
    : 'max-w-3xl mx-auto rounded-2xl px-4 py-3 text-sm border bg-emerald-500/20 border-emerald-400/50 text-emerald-200';
}

function resetFormMode() {
  editingMediaId = null;
  mediaForm.reset();
  clearFieldErrors(mediaForm);
  formTitleEl.textContent = 'Tambah Konten Baru';
  submitBtn.textContent = 'Simpan Konten';
  cancelEditBtn.classList.add('hidden');
  thumbnailPreviewBox.classList.add('hidden');
  thumbnailPreview.src = '';
}

function startEditMode(item) {
  editingMediaId = item.id;
  clearFieldErrors(mediaForm);

  mediaForm.title.value = item.title || '';
  mediaForm.type.value = item.type || 'anime';
  mediaForm.genre.value = item.genre || '';
  mediaForm.year.value = item.year || '';
  mediaForm.thumbnail.value = '';

  formTitleEl.textContent = `Edit Konten #${item.id}`;
  submitBtn.textContent = 'Perbarui Konten';
  cancelEditBtn.classList.remove('hidden');

  if (item.thumbnail_url) {
    thumbnailPreview.src = item.thumbnail_url;
    thumbnailPreviewBox.classList.remove('hidden');
  } else {
    thumbnailPreviewBox.classList.add('hidden');
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderCreatorMedia(items) {
  creatorCountEl.textContent = `${items.length} konten`;

  if (items.length === 0) {
    creatorMediaList.innerHTML = `
      <div class="bg-white/5 border border-white/10 rounded-3xl p-8 text-center text-gray-300">
        Belum ada konten yang kamu buat. Tambahkan konten pertamamu di formulir sebelah!
      </div>
    `;
    return;
  }

  creatorMediaList.innerHTML = items
    .map((item) => {
      const thumbHTML = item.thumbnail_url
        ? `<img src="${escapeHTML(item.thumbnail_url)}" alt="${escapeHTML(item.title)}"
                class="w-20 h-28 object-cover rounded-2xl flex-shrink-0 border border-white/15">`
        : `<div class="w-20 h-28 rounded-2xl flex-shrink-0 bg-gradient-to-br from-flip-indigo to-flip-teal flex items-center justify-center text-xs font-bold text-flip-yellow text-center p-2 border border-white/15">
             ${escapeHTML(TYPE_LABELS[item.type] || item.type)}
           </div>`;

      return `
        <article class="bg-white/5 border border-white/10 rounded-3xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex items-center gap-4 min-w-0">
            ${thumbHTML}
            <div class="min-w-0">
              <span class="inline-block bg-flip-indigo text-flip-yellow text-xs font-bold px-2.5 py-0.5 rounded-full mb-1">
                ${escapeHTML(TYPE_LABELS[item.type] || item.type)}
              </span>
              <h3 class="font-bold text-lg truncate">${escapeHTML(item.title)}</h3>
              <p class="text-sm text-gray-300">
                ${escapeHTML(item.genre || 'Tanpa genre')} · ${escapeHTML(item.year || '-')}
              </p>
              ${item.thumbnail_url ? `<a href="${escapeHTML(item.thumbnail_url)}" target="_blank" rel="noopener noreferrer" class="inline-block text-xs text-flip-yellow/90 hover:underline mt-1">Lihat File Cover &nearr;</a>` : ''}
            </div>
          </div>

          <div class="flex items-center gap-2 flex-shrink-0">
            <button type="button" data-edit-id="${item.id}"
                    class="px-4 py-2 rounded-full text-xs font-bold bg-white/10 hover:bg-flip-yellow hover:text-flip-dark transition-colors">
              Edit
            </button>
            <button type="button" data-delete-id="${item.id}"
                    class="px-4 py-2 rounded-full text-xs font-bold border border-red-400/50 text-red-200 hover:bg-red-500/25 transition-colors">
              Hapus
            </button>
          </div>
        </article>
      `;
    })
    .join('');
}

async function loadCreatorMedia() {
  studioLoading.classList.remove('hidden');
  studioErrorBox.classList.add('hidden');
  creatorMediaList.innerHTML = '';

  try {
    const result = await apiFetch('/creator/media');
    creatorMediaItems = result.data || [];
    renderCreatorMedia(creatorMediaItems);
  } catch (error) {
    studioErrorMsg.textContent =
      error.status === 403
        ? error.message || 'Kamu tidak memiliki izin mengakses Creator Studio.'
        : error.message || 'Gagal memuat daftar konten creator.';
    studioErrorBox.classList.remove('hidden');
  } finally {
    studioLoading.classList.add('hidden');
  }
}

async function handleSubmitMedia(event) {
  event.preventDefault();

  const isEditing = editingMediaId !== null;
  submitBtn.disabled = true;
  submitBtn.textContent = isEditing ? 'Memperbarui...' : 'Menyimpan...';
  clearFieldErrors(mediaForm);

  try {
    const formData = new FormData(mediaForm);

    // Jika file thumbnail tidak dipilih, hapus key kosong agar tidak dianggap invalid saat validasi
    const fileField = thumbnailInput.files[0];
    if (!fileField) {
      formData.delete('thumbnail');
    }

    if (isEditing) {
      formData.append('_method', 'PATCH');
      await apiFetch(`/creator/media/${editingMediaId}`, {
        method: 'POST',
        body: formData,
      });
      showStudioFeedback('Konten berhasil diperbarui!');
    } else {
      await apiFetch('/creator/media', {
        method: 'POST',
        body: formData,
      });
      showStudioFeedback('Konten baru berhasil ditambahkan!');
    }

    resetFormMode();
    await loadCreatorMedia();
  } catch (error) {
    if (error.status === 422 && error.body?.errors) {
      showFieldErrors(mediaForm, error.body.errors);
      showStudioFeedback('Periksa kembali input yang masih belum valid.', true);
    } else if (error.status === 403) {
      showStudioFeedback(error.message || 'Akses ditolak (403). Hanya creator yang berhak.', true);
    } else {
      showStudioFeedback(error.message || 'Gagal menyimpan konten.', true);
    }
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = editingMediaId !== null ? 'Perbarui Konten' : 'Simpan Konten';
  }
}

async function handleDeleteMedia(id, button) {
  const confirmed = confirm('Yakin ingin menghapus konten ini? Tindakan ini tidak bisa dibatalkan.');
  if (!confirmed) return;

  button.disabled = true;
  button.textContent = 'Menghapus...';

  try {
    await apiFetch(`/creator/media/${id}`, { method: 'DELETE' });
    if (editingMediaId === Number(id)) {
      resetFormMode();
    }
    showStudioFeedback('Konten berhasil dihapus.');
    await loadCreatorMedia();
  } catch (error) {
    showStudioFeedback(error.message || 'Gagal menghapus konten.', true);
    button.disabled = false;
    button.textContent = 'Hapus';
  }
}

thumbnailInput.addEventListener('change', () => {
  const file = thumbnailInput.files[0];
  if (file) {
    thumbnailPreview.src = URL.createObjectURL(file);
    thumbnailPreviewBox.classList.remove('hidden');
  } else if (!editingMediaId) {
    thumbnailPreviewBox.classList.add('hidden');
  }
});

creatorMediaList.addEventListener('click', (event) => {
  const editBtn = event.target.closest('button[data-edit-id]');
  if (editBtn) {
    const item = creatorMediaItems.find((m) => Number(m.id) === Number(editBtn.dataset.editId));
    if (item) startEditMode(item);
    return;
  }

  const deleteBtn = event.target.closest('button[data-delete-id]');
  if (deleteBtn) {
    handleDeleteMedia(deleteBtn.dataset.deleteId, deleteBtn);
  }
});

cancelEditBtn.addEventListener('click', resetFormMode);
mediaForm.addEventListener('submit', handleSubmitMedia);
studioRetryBtn.addEventListener('click', loadCreatorMedia);

renderNavigation();
loadCreatorMedia();
