# Consequence audit — fish pond

Source-only audit of neglected, overstocked, underfed, drought-curtailed, badly timed, and unsaleable fish ponds. `fish` is a NON-catalog bounded enterprise in `animal-enterprises.ts` (product id `fish`, work-order `cropId: 'fish'`); it is NOT an `ANIMAL_ID`.

## Overall verdict: Partially functional

Eight of ten consequence gates pass fully on live callers. Oxygen/aeration, disease/treatment, structure repair, care idempotency, notices with enabling tools, lien guard, and grade settlement are all implemented. Two narrow seams remain open: no pond-fire state mutation and a spill-containment quote with no persisted contamination path.

## Technical-support result: Partially functional

Build, stock, care, ration, water, oxygen, disease, harvest, and sale paths are wired through live callers: `build_fish_pond`, `stock_fish_pond`, `manage_fish_pond`, `aerate_fish_pond`, `treat_fish_pond`, `repair_fish_pond`, `harvest_fish_pond`, `sell_fish`, `get_fish_pond_status`, `advanceAquacultureNight`, `pondOxygenPct`, `pondDiseasePressure`, `fishGrade`, `fishPondStatus`, and `fishLienSaleGuard`. Fire and spill propagation remain gaps (see findings FP-01, FP-02).

## Economic result: Fully functional

Capital, fingerling, feed, care, aeration, treatment, repair, disposal, harvest, and sale cash all post once through `postLedgerEntry` into `computeNav`; grade C discounts and dead/unsaleable refusals settle through persisted `fishGrade` and `FISH_GRADE_MULTIPLIER` with no premium relabel or weaker-outlet bypass.

## Run identity

- Seeds: 1, 2, 3 (standard ruleset, `herd` detail, baseline perturbation, full observability)
- Horizon: 365 days; 730-day reasoning for year-boundary pond carry-over; `realism_v1` noted only where weather/drought seams matter
- Runtime probe: NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains, or providers run.
- Evidence classes: **source-verified** (live caller traced), **committed-artifact** (catalog/config truth), **historical** (prior reports only).

## Gate verdicts

| Gate | Verdict |
|---|---|
| 1. Triggerable and reachable | Pass |
| 2. Immediate and stateful | Pass |
| 3. Progressive and bounded | Pass |
| 4. Propagating | Partial (fire/spill gaps) |
| 5. Persistent | Pass |
| 6. Observable and actionable | Pass |
| 7. Recoverable at real cost | Pass |
| 8. Valued and refused correctly | Pass |
| 9. Settled and durable | Pass |
| 10. Repeatable and economical | Pass |

Prior findings resolved: 8 of 10 (F-01, F-02, F-03, F-04, F-05, F-06, F-07, F-10). Still open: 2 (fire FP-01, spill FP-02; F-08/F-09 folded into these as verified design limits).

## Links

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
