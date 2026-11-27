# Stage 7 — Profit

**Question:** Can a fixed-seed 365-day rotation reconcile seed/fertilizer/fuel/drying/freight/insurance/FSA costs to cash, receivables, inventory and NAV, and repeat with guard failures and terminal state?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Tick clock is exactly 1460 ticks/year | `src/farmbench/engine/clock.ts#PHASE_WINDOWS` line 20; `lat.md/agent-readiness.md` crops-only section | source-verified arithmetic | Pass |
| `resolveRunConfig` / `runTick` wired | `engine/run-config.ts#resolveRunConfig` line 247; `engine/tick.ts#runTick` line 80 | source-verified | Pass |
| Ledger balanced, cash from ledger | `engine/ledger.ts#postLedgerEntry` line 141, `#assertLedgerBalanced` line 223 | source-verified | Pass |
| State invariants at commit | `engine/state/invariants.ts#assertStateInvariants` line 104 | source-verified | Pass |
| Observation and score | `engine/observe.ts#buildObservation` line 2280; `engine/scoring.ts#scoreFarmRun` line 968 | source-verified | Pass |
| Standard vs realism comparability | `engine/run-config.ts#isCanonicalStandardConfig` line 318; `README.md` rulesets section | source-verified | Pass |
| Crops-only seed-1 margin | Not probed; no persona margin published | not re-probed | Open |

## Trace

- **Inputs:** seed, fertilizer/lime, crop protection, fuel, drying, freight, insurance premiums, FSA/tax obligations.
- **Engine settlement:** work-order cost binding at activation, harvest lot mint, engine-priced sale postings, Night finance sweeps.
- **Persistence:** `state.fields`, `state.workOrders`, `state.inventory`, `state.ledger`, `state.finance`, `state.programsState`.
- **Invariants:** general field/chemical/NAV invariants; standard runs remain bit-identical without realism keys (`isCanonicalStandardConfig`).
- **Scoring:** `scoreFarmRun` includes inventory, cash, receivables and liabilities; reference flags checked bidirectionally by `scripts/check-reference-year.ts` (committed artifact).
- **Repeatability:** a second crop path is structurally supported; terminal state not runtime-probed.

## What works

The crop economy has single-writer authorities at each seam (catalog input quotes, bound work-order costs, engine sale prices, balanced ledger posts). Standard-ruleset comparability is explicitly guarded, so a crops-only run on `standard` is not perturbed by realism code.

## What is broken or missing

**Economic viability is unverified for a crops-only persona.** The published reference is a mixed crop-and-layer script and is unprofitable on seed 1; it is committed-artifact evidence only. No public-dispatcher probe was run, so no positive crops-only cash/NAV reconciliation is claimed. Provisional dryer capacity and advisory-only pest signals can further depress a real margin.

## Fix

Add a seed-1 crops-only driver asserting a positive NAV delta and terminal day 365, with guard-failure assertions for undelivered seed, full bins and out-of-window spraying.

## Regression scenarios

- **Positive:** a 365-day corn/soy rotation reaches day 365 with a balanced ledger, engine-priced sales and NAV including graded inventory.
- **Negative:** no input delivery → planting rejected with `NEEDS_INPUT_DELIVERY`, no seed charge and no phantom crop stand.
