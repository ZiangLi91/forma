import test from "node:test";
import assert from "node:assert/strict";
import { addAttempt, statistics } from "../dist/js/exercises.js";
import {
  emptyPracticeSession,
  restorePracticeSession,
  restartPracticeSession,
  togglePracticeSession,
  recordPracticeAttempt,
  practiceSessionEvents,
} from "../dist/js/session.js";
const start = "2026-11-23T15:59:00.000Z";
const attempt = (id, answer = "puellam", assisted = false, at = start) => ({
  id,
  qid: "p:puella:acc-sg",
  answer,
  assisted,
  at,
});
const summary = (session, history) =>
  statistics(practiceSessionEvents(session, history));

test("manual start excludes older attempts; switch off freezes and switch on resumes the same session", () => {
  let history = addAttempt([], attempt("before"));
  let session = emptyPracticeSession();
  session = recordPracticeAttempt(session, "before");
  assert.equal(summary(session, history).total, 0);
  session = togglePracticeSession(session, start);
  history = addAttempt(history, attempt("on-1"));
  session = recordPracticeAttempt(session, "on-1");
  session = togglePracticeSession(session);
  history = addAttempt(history, attempt("off", "wrong"));
  session = recordPracticeAttempt(session, "off");
  assert.equal(session.active, false);
  assert.equal(summary(session, history).total, 1);
  assert.equal(summary(session, history).correct, 1);
  session = togglePracticeSession(session);
  history = addAttempt(history, attempt("on-2", "wrong"));
  session = recordPracticeAttempt(session, "on-2");
  assert.equal(session.startedAt, start);
  assert.equal(summary(session, history).total, 2);
  assert.equal(summary(session, history).correct, 1);
  assert.equal(statistics(history).total, 4);
  assert.equal(statistics(history).correct, 2);
});

test("restart clears only session membership, activates counting and leaves daily/cumulative history intact", () => {
  let history = addAttempt([], attempt("first", "wrong")),
    session = recordPracticeAttempt(restartPracticeSession(start), "first");
  const original = JSON.stringify(history),
    dailyBefore = statistics(history);
  session = restartPracticeSession("2026-11-23T16:01:00.000Z");
  assert.equal(session.active, true);
  assert.equal(summary(session, history).total, 0);
  assert.equal(JSON.stringify(history), original);
  assert.deepEqual(statistics(history), dailyBefore);
  history = addAttempt(history, attempt("second"));
  session = recordPracticeAttempt(session, "second");
  assert.equal(summary(session, history).correct, 1);
  assert.equal(summary(session, history).total, 1);
  assert.equal(statistics(history).total, 2);
});

test("session scoring separates assistance, rejects duplicate membership and does not count blank submissions", () => {
  let history = [],
    session = restartPracticeSession(start);
  for (const a of [
    attempt("a"),
    attempt("b", "wrong"),
    attempt("c", "puellam", true),
    attempt("blank", " "),
    attempt("a"),
  ]) {
    const before = history;
    history = addAttempt(history, a);
    if (history !== before) session = recordPracticeAttempt(session, a.id);
  }
  session = recordPracticeAttempt(session, "a");
  assert.deepEqual(session.attemptIds, ["a", "b", "c"]);
  const s = summary(session, history);
  assert.equal(s.total, 2);
  assert.equal(s.correct, 1);
  assert.equal(s.assisted, 1);
  assert.equal(history.length, 3);
});

test("refresh restores active or stopped sessions, midnight does not reset them, and imported history stays excluded", () => {
  let session = restartPracticeSession(start),
    history = [];
  history = addAttempt(history, attempt("before-midnight"));
  session = recordPracticeAttempt(session, "before-midnight");
  session = restorePracticeSession(JSON.parse(JSON.stringify(session)));
  assert.equal(session.active, true);
  history = addAttempt(
    history,
    attempt("after-midnight", "wrong", false, "2026-11-23T16:02:00.000Z"),
  );
  session = recordPracticeAttempt(session, "after-midnight");
  history = addAttempt(
    history,
    attempt("imported", "puellam", false, "2026-11-23T16:03:00.000Z"),
  );
  assert.equal(summary(session, history).total, 2);
  assert.equal(summary(session, history).correct, 1);
  session = restorePracticeSession(
    JSON.parse(JSON.stringify(togglePracticeSession(session))),
  );
  assert.equal(session.active, false);
  assert.equal(summary(session, history).total, 2);
  assert.deepEqual(restorePracticeSession(null), emptyPracticeSession());
  assert.deepEqual(
    restorePracticeSession({
      active: true,
      startedAt: "invalid",
      attemptIds: ["a"],
    }),
    emptyPracticeSession(),
  );
});
