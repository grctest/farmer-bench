# Consequence audit — honey bees

Source-only audit of starved, mite-loaded, queenless, misplaced, spray-exposed, and tainted honey-bee colonies (`bees`, apiary colonies via `manage_bees`, products `honey_extracted` and `pollination`).

## Overall verdict: Partially functional

Nine of ten consequence gates pass on live callers. The only open seam is the absence of an apiary fire or syrup/treatment spill state mutation (recorded as a gap per the prompt, not inferred).

## Technical-support result: Partially functional

Starvation, mite-threshold damage, dearth grace, queen failure, siting/drift, winter/storage settlement, splits, pollination contracts, hive resale, and dead-colony disposal are all wired through live callers: `manage_bees`, `updateColony`, `disposeColony`, `sellHiveColony`, `settleApiaryWinterAndStorage`, `splitGate`, `contractBloomSpray`, `honeyGrade`, `buyerStanding`, `buyerChannelGate`, `apiaryAlerts`, and `get_apiary_quality`. One support gap remains: no apiary/structure fire or syrup/treatment spill writer mutates colonies, honey lots, or liability.

## Economic result: Fully functional

Honey grade, taint, standing, oversupply discount, pollination booking-fee fallback, hive resale, and dead-colony write-off all settle through persisted state with no premium relabel or weaker-outlet bypass; every fee, sale, treatment, and disposal posts once into NAV.

## Run identity

- Seeds: 1, 2, 3 (standard ruleset, `herd` detail, baseline perturbation, full observability)
- Horizon: 365 days; 730-day reasoning for winter survival and carry-over; `realism_v1` noted only where bloom/weather seams matter
- Runtime probe: NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains, or providers run.
- Evidence classes: **source-verified** (live caller traced), **committed-artifact** (catalog truth), **historical** (prior reports only).

## Gate verdicts

| Gate | Verdict |
|---|---|
| 1. Triggerable and reachable | Pass |
| 2. Immediate and stateful | Pass |
| 3. Progressive and bounded | Pass |
| 4. Propagating | Partial (fire/spill gap) |
| 5. Persistent | Pass |
| 6. Observable and actionable | Pass |
| 7. Recoverable at real cost | Pass |
| 8. Valued and refused correctly | Pass |
| 9. Settled and durable | Pass |
| 10. Repeatable and economical | Pass |

Prior findings resolved: 2 of 3 (BE-01, BE-02). Still open: 1 (BE-03 fire/spill).

## Links

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
