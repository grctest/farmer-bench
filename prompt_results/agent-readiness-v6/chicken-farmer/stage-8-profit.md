# Stage 8 — Profit

**Question:** Can a fixed-seed 365-day layer or broiler cycle be reconciled through feed, bedding, health, predation, labor and sale revenue to cash/receivables/inventory/NAV, and repeated without harness faults?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Ledger postings are balanced and cash is recomputed from ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` line 141, `#assertLedgerBalanced` line 223 | source-verified | Pass |
| NAV includes herd, inventory, cash and receivables buckets | `src/farmbench/engine/scoring.ts#computeNav` line 757, `#scoreFarmRun` line 968 | source-verified | Pass |
| Invariants run at commit boundaries | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` line 104; poultry/predation in `invariants-livestock.ts` lines 181,250 | source-verified | Pass |
| Tick system set is fixed across 365 days | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` lines 26–43; `assertSameSystemSet` line 113 | source-verified | Pass |
| Published reference is a committed artifact, not persona evidence | root `README.md` line 3–5; `docs/reference/scripted-year-baseline.json` | committed-artifact | Pass |
| Persona-specific seed-1 margin | No dispatcher probe run; no persona margin published | not re-probed | Open |

## Trace

- **Inputs:** chick/pullet purchase cost, feed/bedding (catalog prices with delivery), health/treatment fees, predation control costs, owner labor hours.
- **Engine settlement:** egg sales via `sellLivestockProduct`; spent hens/meat chickens via minted lots; receivables from processor delivery; taxes/insurance in Night finance.
- **Persistence:** `state.ledger`, `state.finance.cashCents`, `state.inventory`, `state.livestock`, `state.scheduled`.
- **Invariants:** state invariants plus `assertPoultryState`, `assertPredationState`; no runtime execution of these checks was observed in this audit.
- **Scoring:** `scoreFarmRun` recomputes NAV from the persisted components; the published reference flags are checked bidirectionally by `scripts/check-reference-year.ts` (committed-artifact evidence only).
- **Repeatability:** a second hatchery/place/grow-out cycle is supported by `MAX_POULTRY_BATCHES = 12` and the 21+63-day cycle fit; terminal-state reachability was not probed.

## What works

All accounting seams exist with single-writer helpers: postings are balanced, cash is recomputed from the ledger, and the fixed tick system set means adding a poultry enterprise never diverges the simulation. Poultry assets and liabilities are included in scoring, so a layer or broiler enterprise is not invisible to NAV.

## What is broken or missing

**Economic viability is unverified for this persona.** The published reference year uses a mixed crop-and-layer script and is unprofitable on seed 1 (committed artifact); this does not establish a layer/broiler-only margin. The audit did not run a fixed-seed dispatcher, so no positive cash/NAV reconciliation is claimed. The 500-egg incubator cap and the 300-head broiler minimum shape the entry cost but no published budget band exists.

## Fix

Add a fixed-seed persona driver for a layer-only and a broiler-only season with an asserted positive NAV delta, or publish a catalog-derived margin band in `get_profit_levers` labelled as an estimate. Do not infer persona profitability from the mixed scripted reference.

## Regression scenarios

- **Positive:** a 365-day layer-only run reaches terminal day 365 with balanced ledger, one egg-sale posting per collection cycle and NAV including herd value.
- **Negative:** a run with zero feed purchases shows rising hunger/mortality alerts and a lower terminal NAV, with no phantom cash from egg sales.
