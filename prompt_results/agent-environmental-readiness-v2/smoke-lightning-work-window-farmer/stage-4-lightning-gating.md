# Stage 4 — Lightning gating

**Question:** does lightning probability actually close the window for harvest and crew safety?

## Source-verified mechanics

- `workWindowForDay` returns `lightningWindow: true` from the seeded Bernoulli draw (`work-windows.ts:62-69`); `restartDelayHours: 2` then propagates through `workWindowGate` (`work-windows.ts:193-200`).
- In `assessWorkWindow`, lightning takes precedence over smoke: `sprayCode`, `outdoorCode` and both assessment objects report `LIGHTNING_WINDOW` / `status: 'closed'` (`work-windows.ts:136-174`).
- `workWindowAlerts` emits `Lightning window: outdoor crews must pause` at high severity with `manage_work_windows` as the enabling tool (`work-windows.ts:246-253`).
- `info-advice.ts:108-116` uses `workWindowGate(state, 'outdoor')` to ground paid storm advice, so the same verdict drives advisory content, not just refusal.
- `scheduler.ts:1419` supplies the `workWindow` gate to resume context; `carry-over.ts:540-553` maps `LIGHTNING_WINDOW` to a `hold` decision carrying `restartDelayHours`.

## Gaps / broken

- `restartDelayHours` is returned and shown to the agent but has **no live scheduling consumer** in the tick: grep across `src/farmbench` finds it only in `work-windows.ts`, `registry-work-orders.ts`, `scheduler.ts`, `carry-over.ts` and the observation. There is no timer that automatically resumes work 2 hours later; the agent must re-issue a resume call on a later day.
- As in stage 3, lightning does not gate creation of a new `outdoor` work order — only spray/harvest creation and paused-order resume.
- The lightning probability is a fixed base modulated only by the day-of-year band (`work-windows.ts:63`); it is not tied to the day's forecast wind or storm event, so a lightning window can disagree with a calm forecast.

**Verdict:** works as a hard refusal with canonical code and alert; restart delay is informational only. **Runtime-probed: none.**
