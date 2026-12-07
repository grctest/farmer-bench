# Stage 9 - Harvest execution and quality grading

## Stage question

Does a real corn harvest require a matched corn header on a calibrated combine, price bad settings and header mismatch, and mint an integer-bushel graded lot with moisture, dockage and nutrient export persisted rather than a caller-labelled one?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `harvest_field` schema admits `headerId`, `mismatchOverride`, combine settings and `use`; `configure_machine` exposes calibration. |
| Reachable | Pass | source-verified | Opening fleet has `combine_class7` and `corn_header_8row`; a header can be configured to the combine. |
| Executed | Pass | source-verified | Order creation checks machine capability; completion runs `combineLossFromSettings`, `rockIngestionOutcome`, `headerMismatchOutcome` and `harvestToInventory`. |
| Effective | Pass | source-verified | Rotor loss, cracked-grain dockage, header mismatch (18% + 5% dock), rock damage/downtime and moisture all change the lot or the machine. |
| Observable & recoverable | Pass | source-verified | Mismatch needs an explicit override to proceed; rock damage sets `readyTick`/`outOfService`; refusal codes are specific. |
| Settled & durable | Pass | source-verified | Lot grade, moisture, test weight, dockage and harvest report persist on `L-<order>`; single-writer `combineLossApplied` prevents double charge. |
| Repeatable & economical | Pass (technical) | source-verified | `hasCombineLossApplied` makes replay idempotent; no runtime probe. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Corn header 8-row, 6.1 m, 8 kph, crop scope corn/corn_early/sorghum/sunflower | `src/farmbench/catalog/data/equipment.json:810-835` | committed-artifact | Confirmed |
| Class 7 combine 350 bu tank; class 9 420 bu | `equipment.json:196-220` (350), `:223-247` (420) | committed-artifact | Confirmed |
| Combine windows: concave 4-20 mm, fan 600-1200 rpm, speed <= 8 kph | `src/farmbench/engine/machinery.ts:1615-1621` (`COMBINE_SETTING_WINDOWS`) | source-verified | Confirmed |
| Rotor loss from settings | `machinery.ts:1636-1663` (`combineRotorLossPct`) | source-verified | Wired |
| Cracked-grain dockage | `machinery.ts:1665-1683` (`crackedGrainDockPct`) | source-verified | Wired |
| Combine loss applied at settlement | `harvest.ts:355` (`combineLossFromSettings`); consumed `crop-completion-harvest.ts:832-856` | source-verified | Wired |
| Machinery Night pass applies combine loss to unstamped lots | `machinery-system.ts:1449-1549` (`applyCombineLoss`), caller `:669` | source-verified | Wired (the prior audit's "missing" finding is resolved) |
| Header mismatch: 18% field loss + 5% dockage | `harvest.ts:437` (`HEADER_MISMATCH_LOSS_PCT`), `:454` (`headerMismatchOutcome`); `harvestToInventory` `:842-849` | source-verified | Wired |
| Header must cover crop scope | `machinery.ts:967` (`headerCoversCrop`); `machine-capability.ts:94,542,814,950` | source-verified | Wired |
| Rock ingestion: 25,000 cents + two downtime days | `harvest.ts:501` (`ROCK_INGESTION_DAMAGE_CENTS`), `:517` (`rockIngestionOutcome`); consumed `crop-completion-harvest.ts:857-870` | source-verified | Wired |
| Machine configure check | `machinery.ts:832` (`checkMachineConfigure`); tool `machinery-configure.ts:225`; activation `registry-work-order-activation.ts:1482` | source-verified | Wired |
| Lot creation | `harvest.ts:811` (`harvestToInventory`); lot id `L-<order>` `crop-completion-harvest.ts:1299` | source-verified | Wired |
| Integer bushel quantity and 56 lb/bu basis | `harvest.ts:846-852` (safe-integer rounding); `core/units.ts:29-31` (`BUSHEL_WEIGHT_POUNDS.corn = 56`) | source-verified | Confirmed |
| Test-weight band for corn | `crop-quality.ts:2698-2740` (`grainTestWeightBand`); `topGradeFloorForCrop` `:2677-2680` | source-verified | Wired (see CR-F04) |
| Severe moisture gate 22% at sale | `grain-handling.json:15`; `elevator.ts:456-511` (`assertLotSaleable`); `sell_spot` `markets-tool-sell-spot.ts:482-507` | source-verified | Wired |
| Grade/dockage persisted on the lot | `crop-completion-harvest.ts:1270-1400` (test weight, grade, moisture, report) | source-verified | Wired |
| Nutrient export reconciled to the soil pool | `crop-completion-harvest.ts:609-615`; `crop-nutrients.ts:331-411` | source-verified | Wired |
| Invalid lot input throws instead of minting | `harvest.ts:812-852` | source-verified | Fail-closed |

## Full trace

- Public tool: `harvest_field` (`field-work.ts:628`).
- Schema/registration/availability: `field-work.ts:636-661`; one registration; `exportToolSchemas` (`registry.ts:844`); `availableToolsForState` (`registry.ts:747`).
- Handler: `field-work.ts:662-675` -> `createHarvestWorkOrder` (`registry-work-order-harvest.ts:235`), which validates stand maturity, trafficability, catalog price, header scope and combine configuration before booking.
- Engine mutation: `applyCropWorkOrderCompletion` (`crop-completion.ts:1663`) -> `applyHarvestCompletion` (`crop-completion-harvest.ts:357`): `harvestedYield` (`yield.ts:75`), `settleCropNutrientsAtHarvest` (`crop-nutrients.ts:331`), combine loss, rock outcome, `harvestToInventory` (`harvest.ts:811`), field history and residue.
- Scheduler/Night: scheduler dispatches the order and posts fuel/wear; the machinery system's Night/phase pass (`applyCombineLoss`, `machinery-system.ts:669`) covers lots not stamped `combineLossApplied` (the harvest lot is stamped at `crop-completion-harvest.ts:1324`).
- Observation: harvest report on the lot (`crop-completion-harvest.ts:1361+`), field status, storage status.
- Ledger/NAV: harvest labour/fuel by the scheduler; the lot enters inventory and NAV; mine of cash happens only at sale (stage 10).
- Invariants: lot ids unique (`state/invariants.ts:1252-1272`), safe-integer quantity/value (`:1445-1447`).

## Source-verified specifics

- The corn header scopes exactly `corn`, `corn_early`, `sorghum`, `sunflower`; a grain header or no header fails the capability verdict for corn unless the agent acknowledges a priced mismatch.
- A boom of settings outside the windows adds rotor loss (capped at 12% raw, 25% at settlement) and cracked dockage (capped 4%); an overdue combine calibration adds the 2-point base rotor loss (`COMBINE_ROTOR_LOSS_BASE_PCT`, `machinery.ts:1624`).
- The harvest lot is created with `combineLossApplied: true` (`crop-completion-harvest.ts:1324`), which is the single-writer guard the Night machinery pass checks (`machinery-system.ts:1521`).

## Gaps

- **CR-F04 (Low)**: realized test weight at full stand quality is 60 lb/bu (54 + 6) around the catalog's 56, not the published 56.
- No runtime probe: the full harvest-to-lot path is source-verified only.
