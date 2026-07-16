/* ============================================================
   StudentHub — upload.js  (upload.html)
   Student picks Class -> Chapter name (existing or brand new —
   naming a new chapter creates it automatically), then uploads.
   ============================================================ */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await Session.ready;
  if (!user) return;

  const classSelect = document.getElementById('class-select');
  const chapterInput = document.getElementById('chapter-name');
  const chapterOptions = document.getElementById('chapter-options');
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const fileList = document.getElementById('file-list');
  const anonToggle = document.getElementById('anon-toggle');
  const pillSelect = document.getElementById('category-pills');
  const submitBtn = document.getElementById('submit-upload');
  const successState = document.getElementById('upload-success');
  const uploadForm = document.getElementById('upload-form');

  let selectedCategory = 'notes';
  let currentFile = null;

  StudentHub.attachRippleAll('.btn');

  /* ---------------- Class setup ---------------- */
  const classes = await DataService.getClasses();
  const activeClasses = classes.filter((c) => c.status === 'active');
  const requestedClass = StudentHub.qs('class') || user.classId;
  const requestedChapter = StudentHub.qs('chapter'); // chapter NAME, not id

  classSelect.innerHTML = activeClasses.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
  if (requestedClass && activeClasses.some((c) => c.id === requestedClass)) classSelect.value = requestedClass;

  async function loadChapterOptions() {
    if (!classSelect.value) return;
    const chapters = await DataService.getChaptersForClass(classSelect.value);
    chapterOptions.innerHTML = chapters.map((ch) => `<option value="${ch.name}"></option>`).join('');
  }

  classSelect.addEventListener('change', loadChapterOptions);
  await loadChapterOptions();
  if (requestedChapter) chapterInput.value = requestedChapter;

  /* ---------------- Category pills ---------------- */
  pillSelect.querySelectorAll('.pill-option').forEach((pill) => {
    pill.addEventListener('click', () => {
      pillSelect.querySelectorAll('.pill-option').forEach((p) => p.classList.remove('selected'));
      pill.classList.add('selected');
      selectedCategory = pill.dataset.category;
    });
  });

  /* ---------------- Anonymous toggle ---------------- */
  anonToggle.addEventListener('click', () => anonToggle.classList.toggle('on'));

  /* ---------------- Drag & drop ---------------- */
  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('drag-over'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    handleFiles(e.dataTransfer.files);
  });
  fileInput.addEventListener('change', () => handleFiles(fileInput.files));

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function handleFiles(fileArr) {
    const file = fileArr[0];
    if (!file) return;
    const allowed = ['application/pdf', 'image/png', 'image/jpeg'];
    if (!allowed.includes(file.type)) {
      StudentHub.toast('Only PDF, PNG, or JPG files are allowed', { icon: 'x' });
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      StudentHub.toast('File is too large — 20MB max', { icon: 'x' });
      return;
    }
    currentFile = file;
    fileList.innerHTML = `
      <div class="upload-file-row">
        <div class="file-icon">${StudentHub.icon('file-text')}</div>
        <div class="file-meta">
          <div class="file-name">${file.name}</div>
          <div class="file-size">${formatBytes(file.size)}</div>
        </div>
        <button type="button" class="remove-file" aria-label="Remove file">${StudentHub.icon('x')}</button>
      </div>`;
    fileList.querySelector('.remove-file').addEventListener('click', () => {
      currentFile = null;
      fileList.innerHTML = '';
    });
  }

  /* ---------------- Submit ---------------- */
  uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentFile) { StudentHub.toast('Add a file before uploading', { icon: 'x' }); return; }

    const titleInput = document.getElementById('resource-title');
    if (!titleInput.value.trim()) { StudentHub.toast('Give your resource a title', { icon: 'x' }); titleInput.focus(); return; }
    if (!chapterInput.value.trim()) { StudentHub.toast('Enter a chapter name (existing or new)', { icon: 'x' }); chapterInput.focus(); return; }
    if (!classSelect.value) { StudentHub.toast('Choose a class', { icon: 'x' }); return; }

    submitBtn.classList.add('loading');
    submitBtn.disabled = true;

    try {
      await DataService.uploadResource(classSelect.value, {
        chapterName: chapterInput.value.trim(),
        title: titleInput.value.trim(),
        category: selectedCategory,
        anonymous: anonToggle.classList.contains('on'),
        file: currentFile,
      });
      uploadForm.classList.add('hidden');
      successState.classList.remove('hidden');
    } catch (err) {
      StudentHub.toast(err.message, { icon: 'x' });
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
    }
  });

  document.getElementById('upload-another')?.addEventListener('click', () => {
    successState.classList.add('hidden');
    uploadForm.classList.remove('hidden');
    uploadForm.reset();
    fileList.innerHTML = '';
    currentFile = null;
    submitBtn.classList.remove('loading');
    submitBtn.disabled = false;
    loadChapterOptions();
  });
});
