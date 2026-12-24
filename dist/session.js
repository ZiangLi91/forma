// Explicit membership keeps session resets and imported history independent.
export function emptyPracticeSession() {
  return { active: false, startedAt: null, attemptIds: [] };
}
export function restorePracticeSession(value) {
  if (
    !value ||
    typeof value.active !== "boolean" ||
    !Array.isArray(value.attemptIds) ||
    value.attemptIds.length > 100000
  )
    return emptyPracticeSession();
  if (
    value.startedAt !== null &&
    (typeof value.startedAt !== "string" ||
      !Number.isFinite(Date.parse(value.startedAt)))
  )
    return emptyPracticeSession();
  if (
    value.attemptIds.some(
      (id) => typeof id !== "string" || !id || id.length > 100,
    )
  )
    return emptyPracticeSession();
  if (value.startedAt === null) return emptyPracticeSession();
  return {
    active: value.active,
    startedAt: value.startedAt,
    attemptIds: [...new Set(value.attemptIds)],
  };
}
export function restartPracticeSession(now = new Date().toISOString()) {
  return { active: true, startedAt: now, attemptIds: [] };
}
export function togglePracticeSession(session, now = new Date().toISOString()) {
  return session.startedAt
    ? { ...session, active: !session.active }
    : restartPracticeSession(now);
}
export function recordPracticeAttempt(session, attemptId) {
  if (!session.active || session.attemptIds.includes(attemptId)) return session;
  return { ...session, attemptIds: [...session.attemptIds, attemptId] };
}
export function practiceSessionEvents(session, events) {
  const ids = new Set(session.attemptIds);
  return events.filter((event) => ids.has(event.id));
}
