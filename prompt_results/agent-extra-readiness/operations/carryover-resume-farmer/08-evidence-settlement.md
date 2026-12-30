# 8. Evidence and settlement — is the year-scale proof real or cosmetic?

**Verdict: cosmetic at the settlement level.** The bounded rules themselves fire
in a seed-1 tick probe, but the "sunk cost" settlement never books, the
telemetry only counts resumes, and no committed seed-1 reference scenario
exercises paused/overdue carry-over over a full 365-day year.

## What the design says

- `lat.md/scheduler.md#Carry-over and resume`: `#applyResumeCancel` "cancels
  the order, emits the reason as a notice, and books any priced sunk cost. Zero
  cost decisions leave the ledger untouched."
- `lat.md/validity-evidence.md` / `launch` / `scoring` presume a completed
  365-day run whose manifests and archives carry audit evidence.
- `src/farmbench/validity/exploits.ts#EXPLOIT_BOT_IDS` publishes the
  `stale_pause` bot with expectation "auto-cancelled with sunk cost".

## What the code does

- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` returns
  `sunkCostCents: 0` in **both** cancel branches (past cap and closed window;
  lines ~682 and ~717). Grep confirms no non-test caller ever constructs a
  non-zero value, so `#applyResumeCancel`'s ledger branch
  (`cost > 0 ? postLedgerEntry(...) : state.ledger`) is unreachable in practice.
- The Night stale-cancel path (`createSchedulerSystem`, ~line 2375) calls
  `cancelWorkOrder(carried, 'stale_paused_order')` directly; it does not use
  `applyResumeCancel` at all, so there is no settlement code in that branch.
- `#ResumeTelemetry` (`carry-over.ts`) has `resumeCount`,
  `idleWhilePausedHours`, `priorityOverrides` and optional `plannedResumes`. It
  has no cancel count and no paused-TTL accounting.
- `src/farmbench/validity/exploits.ts` builds the `stale_pause` expectation from
  a caller-supplied `sunk` record defaulting to `80_000` cents
  (`input.sunk ?? { sunkCostCents: 80_000 }`), not from the engine's actual
  settlement; it will report a loss even when the engine books nothing.

## Probe evidence

- `runtime-probed (seeded tick)`,
  `probes/probe-night-bounds.seed1.out`: the paused-TTL cancel at age 21 leaves
  the ledger unchanged —
  `"ledgerPostingsBeforeCancel": 1, "ledgerPostingsAfterCancel": 1`.
- `runtime-probed (dispatcher)`,
  `probes/probe-orientation-conditions.seed1.out`: a successful manual resume
  records `resumeTelemetry: { resumeCount: 1, idleWhilePausedHours: 0,
  priorityOverrides: 0 }`, with no cancel counter.
- `reference-artifact`: `docs/reference/scripted-year-baseline.json` has 12
  `mechanicScenarios` (`pulse_grain_sale`, `limit_order_fill`, …,
  `forage_byproduct_sale`) and none of them exercises pause/resume or overdue
  cancellation. There is therefore no committed year-scale artifact proving the
  carry-over rules hold over a 365-day season.

## Gaps found here

1. **No sunk-cost settlement exists.** The only value returned is `0`; the
   `"stale pause is auto-cancelled with sunk cost"` exploit expectation is a
   hard-coded constant. Fix: compute the cost from persisted order state (for
   example the accrued fuel/wear already charged to the order or a published
   cancellation fee) and pass it to `applyResumeCancel` from both the Night TTL
   path and `autoResumeDecision`.
2. **Telemetry cannot prove cancels happened.** Add `cancelCount` and
   `stalePausedCancels` to `ResumeTelemetry` and record them on both cancel
   branches.
3. **No seed-1 carry-over reference scenario.** Add a `mechanicScenario` to
   `docs/reference/scripted-year-baseline.json` (or a dedicated validity probe)
   that pauses an order, advances past the 21-day cap and asserts the engine's
   `cancelled` status and notice. Without it the year-scale assertion rests only
   on source inspection.
4. **365-day live dispatcher year not executed.** See
   [verification.md](verification.md): one simulated day costs ~14 s here, so a
   365-day live run is impractical within this audit window; the committed
   seed-1 baseline is the only year-scale reference and does not cover this
   slice.
