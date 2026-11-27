# Stage 6 — Advice and letters

**Question:** are advice and letters dated and flagged on the same schedule as imagery?

**Source-verified — letters: yes; advice: dated but not pre-flagged.**

**Letters:** `receiveLetters` (`letters.ts:229-280`) assigns `arrivalDay`, `dueDay = min(365, arrivalDay + template.dueDays)` and `expiresDay = dueDay`; `letterExpiry` uses `infoNotExpired`. `lettersAlerts` (lines 433-457) fires for every arrived, unrouted letter — both before and after the due day — with `daysToDue`, `overdue` severity and `enablingTool: 'manage_mail'`. This is at least as proactive as imagery.

**Advice:** `get_advice` sets `expiresAt = addInfoDays(current, ADVICE_FRESHNESS_DAYS = 3)` (`info-advice.ts:68`, 498) and `buildObservation` publishes each active read's `expiresAt` (`observe.ts:2391-2400`). But there is no `adviceAlerts` helper and no pre-expiry warning anywhere: `staleRead` (lines 181-198) only detects an already-expired read when the agent supplies its `adviceReadId`, returning `STALE_ADVICE` at the moment of use. `infoNotExpired` is inclusive, so on the expiry day the read still works and no warning is raised.

**Verdict:** advice is dated and correctly rejected after expiry, but is not flagged *before* expiry as the lens requires. **Fix:** add an `adviceAlerts` helper in `info-state.ts`/`market-advice.ts` that emits `advice:expiring:<id>` when `compareInfoDates(expiresAt, current) <= 2`, with `enablingTool: 'get_advice'` and the source/topic needed to refresh; join it into `buildObservation` alongside `imageryAlerts`.
