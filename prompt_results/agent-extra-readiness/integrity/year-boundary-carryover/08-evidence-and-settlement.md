# Stage 8 — Evidence and settlement

**Design claim.** A fixed-seed 365-day year should show TTL, caps, machine holds and ages intact past day 365.

**Source-verified settlement summary.**
- Pause TTL uses `absoluteRunDay` when the caller supplies `clock.yearIndex`: `carry-over.ts#pausedDays:260-277`, live Night caller `scheduler/index.ts:1898-1913`.
- Machine hold uses the same path: `carry-over.ts#isStale:280-289`, Night caller `scheduler/index.ts:1924-1929`.
- Overdue bump cap is enforced nightly with a persisted counter: `scheduler/index.ts:1972-1979`, `OVERDUE_BUMP_CAP = 7` (`carry-over.ts:57`); auto-cancel at 21 absolute days overdue (`:1956-1961`).
- Resume decisions are re-validated through `autoResumeDecision` with explicit year indices in both tool and Night callers (`tools/registry/scheduler.ts:1402-1420`, `scheduler/index.ts:2004-2021`).
- Lifecycle expiry compares `(yearIndex, day)` pairs (`options.ts:443-452`, `ecosystem-markets.ts:434-446`) from the Night composer caller `finance-system.ts:119`.
- Bounded sleep/clock: `phase-controller.ts#parseSleepRequest` `(1, 30]`, `phase-advance.ts#advanceSleepDays` with `MAX_END_DAY_TRANSITIONS = 5`.

**What works (source-verified).** The suspected boundary-reset seam is not present; all tracked carryover values are absolute-day or `(yearIndex, day)` keyed and their live callers supply the year index. The bounds (21-day cancel, 7 bumps, 5-day hold) are applied continuously across the boundary.

**What is broken/missing for an agent.**
1. No `carryover` observation block — remaining TTL, bump budget and hold days are invisible (Stages 1-4).
2. Nullable `pausedYearIndex`/`dueYearIndex` legacy states age as 0 until re-anchored (Stage 5).
3. Manual tool resume relaxes the operator gate vs the Night path (Stage 6).
4. **Probe blocker:** `bun` unavailable; no `--seed 1` dispatcher probe or test run was performed, so no observed runtime diff across the boundary is claimed.

**Settlement verdict.** Carryover mechanics are live and correctly keyed in source; the remaining work is observability and a fixed-seed boundary regression test. See [findings-and-fixes.md](findings-and-fixes.md).

**Evidence class:** source-verified. No runtime probe run.
