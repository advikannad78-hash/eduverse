/* ============================================================
   StudentHub — dataService.js
   Talks to the real backend. Flow is Class -> Chapter -> Notes
   (no Section, no Subject-as-browsing-layer). "Subjects" here
   means the fixed rating catalog (Maths/Science/...) used only
   for onboarding + the generated study routine.
   ============================================================ */

const DataService = (() => {
  const cache = { classes: null, subjectCatalog: null };

  async function getClasses() {
    if (!cache.classes) cache.classes = await Api.get('/classes');
    return cache.classes;
  }

  async function getClassById(id) {
    try { return await Api.get(`/classes/${id}`); } catch (e) { return null; }
  }

  async function getChaptersForClass(classId) {
    return Api.get(`/classes/${classId}/chapters`);
  }

  /** Creates a chapter if it doesn't already exist (case-insensitive match) for that class. */
  async function createChapter(classId, name) {
    return Api.post(`/classes/${classId}/chapters`, { name });
  }

  async function getChapterById(chapterId) {
    try { return await Api.get(`/chapters/${chapterId}`); } catch (e) { return null; }
  }

  const CATEGORY_LABELS = {
    notes: 'Notes',
    questionBank: 'Question Bank',
    formulaSheet: 'Formula Sheet',
    previousTests: 'Previous Tests',
  };

  async function getResourcesFor(chapterId) {
    const [notes, questionBank, formulaSheet, previousTests, pinned] = await Promise.all([
      Api.get(`/chapters/${chapterId}/resources?category=notes`),
      Api.get(`/chapters/${chapterId}/resources?category=questionBank`),
      Api.get(`/chapters/${chapterId}/resources?category=formulaSheet`),
      Api.get(`/chapters/${chapterId}/resources?category=previousTests`),
      Api.get(`/chapters/${chapterId}/resources?category=pinned`),
    ]);
    return { notes, questionBank, formulaSheet, previousTests, pinned: pinned.map((r) => r.id) };
  }

  async function getChapterStats(chapterId) {
    return Api.get(`/chapters/${chapterId}/resources/stats`);
  }

  /** Uploads a note, creating the chapter on the fly if it's a new name within that class. */
  async function uploadResource(classId, { chapterName, title, category, anonymous, file }) {
    const form = new FormData();
    form.append('chapterName', chapterName);
    form.append('title', title);
    form.append('category', category);
    form.append('anonymous', anonymous ? 'true' : 'false');
    form.append('file', file);
    return Api.upload(`/classes/${classId}/resources`, form);
  }

  const toggleLike = (resourceId) => Api.post(`/resources/${resourceId}/like`);
  const toggleBookmark = (resourceId) => Api.post(`/resources/${resourceId}/bookmark`);
  const deleteResource = (resourceId) => Api.del(`/resources/${resourceId}`);
  const getLeaderboard = (limit = 10) => Api.get(`/leaderboard?limit=${limit}`);

  const getNotifications = () => Api.get('/notifications');
  const getUnreadCount = () => Api.get('/notifications/unread-count');
  const markNotificationRead = (id) => Api.patch(`/notifications/${id}/read`);
  const markAllNotificationsRead = () => Api.post('/notifications/read-all');

  /* ---------------- Onboarding: subject catalog + self-ratings ---------------- */
  async function getSubjectCatalog() {
    if (!cache.subjectCatalog) cache.subjectCatalog = await Api.get('/subjects');
    return cache.subjectCatalog;
  }
  const getMyRatings = () => Api.get('/users/me/ratings');
  const submitRatings = (classId, ratings) => Api.post('/users/me/ratings', { classId, ratings });

  /* ---------------- Fixed study routine ---------------- */
  const getRoutine = () => Api.get('/users/me/routine');
  const getTodayRoutine = () => Api.get('/users/me/routine/today');
  const regenerateRoutine = () => Api.post('/users/me/routine/regenerate');
  const checkRoutineItem = (id) => Api.post(`/users/me/routine/items/${id}/check`);

  /* ---------------- Quizzes ---------------- */
  const getQuizzesForChapter = (chapterId) => Api.get(`/chapters/${chapterId}/quizzes`);
  const getQuiz = (quizId) => Api.get(`/quizzes/${quizId}`);
  const submitQuizAttempt = (quizId, answers) => Api.post(`/quizzes/${quizId}/attempt`, { answers });

  /* ---------------- Live & recorded classes ---------------- */
  const getLiveClasses = (classId) => Api.get(`/classes/${classId}/live-classes`);

  /* ---------------- Support tickets ---------------- */
  const getMyTickets = () => Api.get('/support/tickets');
  const createTicket = (subject, message) => Api.post('/support/tickets', { subject, message });
  const getTicket = (id) => Api.get(`/support/tickets/${id}`);
  const replyToTicket = (id, message) => Api.post(`/support/tickets/${id}/replies`, { message });

  return {
    getClasses, getClassById,
    getChaptersForClass, createChapter, getChapterById,
    getResourcesFor, getChapterStats, uploadResource,
    toggleLike, toggleBookmark, deleteResource, getLeaderboard,
    getNotifications, getUnreadCount, markNotificationRead, markAllNotificationsRead,
    getSubjectCatalog, getMyRatings, submitRatings,
    getRoutine, getTodayRoutine, regenerateRoutine, checkRoutineItem,
    getQuizzesForChapter, getQuiz, submitQuizAttempt,
    getLiveClasses,
    getMyTickets, createTicket, getTicket, replyToTicket,
    CATEGORY_LABELS,
  };
})();
