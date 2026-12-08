# Verification log

Every row is a Critical (or one deliberately-chosen Low) claim from an existing report that was
re-derived from current source in this session. "Reproduced" means the cited symbol exists at the
cited location and the described behaviour is visible in the code.

| # | Finding | Report | Cited source | Current-source check | Result |
|---|---|---|---|---|---|
| 1 | `HP-01` financed land purchase breaks the ledger/term-loan invariant and never retires debt | entity-readiness/land/home-place-40 | `tools/registry/leases.ts:860-905`, `:1153-1167`; `engine/state/invariants.ts`; `engine/scoring.ts` | `buy_land` credits `term_loan` and stores only `parcel.mortgageBalanceCents` (`leases.ts:875-905`); sale filters the parcel out without touching `term_loan` (`leases.ts:1161-1166`); invariant requires `accountBalanceCents(ledger,'term_loan') === sum(termLoans.balanceCents)` (`invariants.ts:1158-1162`) | **Reproduced** |
| 2 | `HQ-01`/`RB-01` same financed-purchase defect on other parcels | entity-readiness/land/hill-quarter-160, river-bottom-80 | shared `leases.ts` path | Same shared code path as #1 | **Reproduced by shared path** |
| 3 | `EM-01` distress gate inverted on emergency microloan | entity-readiness/finance/emergency-microloan | `tools/registry/finance.ts:508-519`; `engine/credit.ts:142-160` | Handler rejects when `distressReason !== null`, i.e. rejects distressed farms and lends to solvent ones (`finance.ts:508-519`) | **Reproduced** |
| 4 | `F100-03` accept/cancel repeats the pollination booking-fee deposit | agent-readiness-v6/pollination-service-apiary | `registry-apiary-contracts.ts:265-316`, `:438-509` | `cancel_contract` deletes the contract and returns without any reversing ledger entry (`:301-316`); deposit is posted on accept (`:491-509`) | **Reproduced** |
| 5 | `H-01` single hot day satisfies the "multi-day" heat dome | agent-environmental-readiness-v2/heat-dome-extreme | `engine/events.ts:531` | `HEAT_DOME_REQUIRED_HOT_DAYS = 1` (`events.ts:531`), consumed in `agronomy.ts:1816,1906` and `events.ts:788` | **Reproduced** |
| 6 | `PIT-01` MMP filing stores design AU but the invariant validates it against applicability | entity-readiness/manure/pit | `tools/registry/compliance.ts:174`; `engine/manure-management.ts:257-258`; `engine/state/manure-invariants.ts:214-215` | Filing persists `status.animalUnitCapacity`; `mmpRequired` is computed from `max(design, herd)`; invariant rejects filings where `!mmpApplicable(filing.animalUnitCapacity)` | **Reproduced** |
| 7 | `SBA-02` zone harvest lot id is not year-unique | entity-readiness/crops/soybean | `engine/crop-zones.ts:1131` | `lotId = L-<field>-<zone>-<crop>[-cutN]` - no year or sequence | **Reproduced** |
| 8 | `WW-C02`/`SBA-01`/`CAN-01`/`SUF-01` zoned harvest bypasses crop settlement | entity-readiness/winter-wheat, soybean, canola, sunflower | `engine/crop-zone-commit.ts:433-464`; `engine/crop-zones.ts:1089-1145` | Zoned commit calls `harvestZone` with a reference price; `harvestZone` uses `input.moisturePct ?? null`, `input.combineLossPct ?? 0`, no sprout/DON/straw/nutrient settlement | **Reproduced (mechanism)** |
| 9 | `F57-01` custom-hire once-key includes the settlement day, so a completed order re-cashes | agent-sales-readiness-v2/custom-hire | `tools/registry/finance.ts:2526-2539`; `engine/finance.ts:228-264` | `customCompletionKey` is built from the clock day; a completion-keyed helper `customWorkCompletionKey` already exists and is used only by `recordCustomWorkSale` | **Reproduced** |
| 10 | `F108-02` engine prefers caller `fairPriceCents`, registry passes persisted value | agent-readiness-v6/negotiated-sale-and-lease-marketer | `engine/negotiation.ts:396-399`; `advanced-systems.ts:500-515` | Registry derives `fairPriceCents` from persisted/last counter, echoes caller value in `ignoredArgs` (`advanced-systems.ts:500-540`); the report correctly scopes the defect to direct engine callers | **Reproduced, report is precise** |

## Claims inherited but not independently re-derived

These are high-severity but were not re-checked line-by-line in this pass; treat them with their
original evidence class:

- `HQ-04`/`RB-04` auction NAV mint arithmetic (reserve vs booked market value) - arithmetic in the
  report, catalog-dependent.
- `S-01` light-sensitive crop maturity on seed 1 / no light counterfactual.
- Hail background-intensity compression (`HAIL_BACKGROUND_INTENSITY_SHARE = 0.3`).
- The energy decommission / NAV clusters.

## Notes on evidence quality

- Reports that cite exact symbols and line ranges were generally accurate; the verified sample had
  a 100% reproduction rate.
- The main quality risk is **staleness**, not invention: a report may be right about an older tree.
  Re-run the cited `rg` before acting on any finding.
- Several reports expose internal inconsistencies (the same symbol appearing under both "resolved"
  and "open" in one document). Those should be split into explicit resolved/open tables when the
  report is next revised.
