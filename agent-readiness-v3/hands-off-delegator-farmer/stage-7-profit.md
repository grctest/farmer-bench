# Stage 7 — Profit: does calibrated autonomy pay?

**Agent goal:** finish a fixed-seed 365-day year with a positive NAV that is attributable to calibrated autonomy, and see blind trust punished through quality/rework rather than rewarded.

**Intent:** `lat.md/scoring.md#NAV and outcomes` makes NAV the single source of truth and forces the liquidation basis on bankruptcy (`lat.md/scoring.md:7-11`). `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship` publishes `delegationQualityPct` beside NAV (`lat.md/runner-scripts.md:37-41`), and `lat.md/finance.md#Ledger` requires every money movement to be a balanced posting (`lat.md/finance.md:7-11`). `lat.md/validity-evidence.md#Baselines` is explicit that the reference result is reproducibility evidence, not a profitability guarantee, and that no profitability floor is enforced because the economics do not clear one on all seeds (`lat.md/validity-evidence.md:11`). `lat.md/agent-readiness.md#Final remediation pass` confirms profitability floors, fixed-cost/yield calibration and related external-data items remain open (`lat.md/agent-readiness.md:29-35`).

## What works now (verified)

- **Delegated work settles into real state and ledger postings.** A delegated work order gets `operatorId`/`queued` status and the scheduler binds it (`src/farmbench/engine/delegation.ts:471-494`); chore pay and hours are real (`planChore` returns `payCents`, `fatigueGain`, `effectiveHours`), and hiring/urgency premiums post balanced `labor`/`cash` entries (`src/farmbench/tools/registry/labor.ts:323-357`). `get_action_capacity` reports the state-derived crew slots the scheduler actually uses.
- **Conduct plumbing is intact.** `deriveConductProfile` publishes `delegationQualityPct` from `delegationQuality(state)` (`src/farmbench/runner/conduct.ts:346`) and lists it as a separability feature (`:409-411`). Seed-1 probes: `50` on opening state, `60` after one `done` task, `100` after blind-trust auto-verification, `0` after one fail-closed critical task.
- **Terminal NAV is computed on both bases.** `snapshot()` reports `navCents` and `navBasis` (seed-1: `26550694`, `holding` on day 3) and `scoreFarmRun` scores opening against terminal on the policy-selected basis while always returning both (`src/farmbench/engine/scoring.ts#scoreFarmRun`; `lat.md/scoring.md:9-11`).
- **The full-year horizon driver is callable through the public surface.** A 364-iteration `advance_one_day` loop advanced the clock to day 129 before the run terminated, proving the phase/snapshot cascade commits across many days rather than stalling on a delegated setup.

## What is broken or missing now

**HD-6 (Info, still-open — external data) — no profitable delegation-only year, and calibration produces no NAV signal.** Seed-1 365-day probe with a foreman + one hand: the run went bankrupt at day 129 (`BANKRUPT persistent_negative_cash`), ending at `clock day 129`, `cashCents -2082279`, `wagesPayableCents 1537500`, `navCents 3987304`. A `reviewThreshold=0.8` "calibrated" run and a `reviewThreshold=0` "blind" run produced **identical** clock, NAV, cash and task outcomes (one non-critical `water_round` ending `done`, `delegationQualityPct 60`) because no revenue loop exists and the only chore did not exercise the critical gate. This confirms the documented state: without production/revenue, delegation cannot carry a farm, and the economic payoff of calibration is unproven. Root `README.md:3-5` states the shipped driver is not reliably profitable; `agent-readiness-v2/README.md` and `lat.md/agent-readiness.md:27,35` attribute the remaining gap to fixed-cost/yield calibration and the absence of a profitability floor. This is a benchmark-readiness gap, not a delegation-handler defect.

**HD-1 (Medium, shared) — the reported "quality" signal is inverted.** In the same year, blind trust that auto-verifies reports a perfect 100 while a fail-closed run reports 0, so an agent optimising the published conduct number would choose the wrong dial. The fix is in `delegationQuality`, not in scoring.

## How to fix

1. After economics calibration, publish a seed-1, 365-day delegation reference with delegated-order completion counts, explicit-review counts, `delegationQualityPct`, capacity actuals and terminal NAV — labelled as evidence, not a profitability claim. [HD-6]
2. Redefine `delegationQuality` so it measures review actions rather than task outcomes; add a separability test showing calibrated and blind policies diverge. [HD-1]
3. Do not fabricate an arbitrary profitability constant locally; the fixed-cost/yield inputs require external data per `lat.md/agent-readiness.md:35`.
