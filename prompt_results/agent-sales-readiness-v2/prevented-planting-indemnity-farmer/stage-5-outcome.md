# Stage 5 - Outcome

Question: does a fixed-seed year show one real cash posting while an unfiled or duplicate
notice pays nothing?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Indemnity maths | `preventedPlantingCentsForCrop` | `acres x guarantee/acre x crop factor` | `src/farmbench/engine/insurance-engine.ts:304` |
| Guarantee | `insuranceGuaranteeCentsPerAcre` | `aph x coverage x projectedPrice` | `src/farmbench/engine/insurance-engine.ts:245` |
| Cash posting | `settleDuePreventedPlanting` | `cash` debit / `other_income` credit, then paid marker | `src/farmbench/engine/insurance-engine.ts:498` |
| Unfiled case | no scheduled item | settlement filters `kind === PREVENTED_PLANTING_KIND` | `src/farmbench/engine/insurance-engine.ts:451` |
| Duplicate case | paid marker / in-pass set | dropped with notice, no posting | `src/farmbench/engine/insurance-engine.ts:470` |
| Ledger integrity | `postLedgerEntry` | balanced posting required | `src/farmbench/engine/ledger.ts` |

## What works

- An honest claim posts exactly one balanced entry, updates `finance.cashCents` from the ledger,
  removes the scheduled item and stamps the paid marker.
- An unfiled claim has nothing scheduled, so nothing settles.
- A duplicate is dropped without a posting.

## What is broken or missing

- **A claim does not require the acres to be unplanted.** The handler checks policy, event,
  coverage, acreage report and acre caps, but never checks that the claimed acres have no crop
  stand and were not harvested (`src/farmbench/tools/registry/insurance.ts:602-746`). The
  year-end crop settlement is a separate path, so the same acres can collect both a
  prevented-planting indemnity and a harvested-crop indemnity.
- **Final planting day and Dec 10 cutoff are not gated.** `rmaClaimTimeliness` is only used by
  `report_crop_loss` (`insurance-engine.ts:827`); the prevented-planting handler accepts a claim
  whenever the event is active, even after `finalPlantingDay`.
- The claim pays per event (see stage 4), so the "one posting" property is per event, not per year.

## Fixes

- Require the claimed acres to be unplanted (no stand on those acres, not in `harvestLog`) and cap
  cumulative claimed acres per policy year.
- Reject claims after the crop's `finalPlantingDay` (and the Dec 10 hard cutoff), returning the same
  timeliness reasons as the crop-loss path.
- Add positive/negative regressions: a genuine prevented-planting year pays once; a planted-and-harvested
  acre claimed as prevented pays zero; a second event does not re-pay.
