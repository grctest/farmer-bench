# Consequence audit - combines and headers

Source-first audit of neglected, delayed, misconfigured, contaminated, broken or
unsafe grain harvest equipment, following header/combine setup through field
loss, grain quality, downtime, storage, refusal, ledger and NAV.

## Scope

Primary assets (catalog ids are `machineId` and `equipmentId` for opening
units; purchased units receive a generated `machineId`):

- `combine_class7` - used class 7 combine, opening fleet (condition 60, 4,100 h,
  350 bu catalog tank, 500 L fuel, 4 ac/h, 32 L/h).
- `combine_class9` - class 9 combine, catalog only (T2, 35-day lead, 420 bu,
  700 L, 7 ac/h, 45 L/h). Acquisition-gated by `machineTierAllowedFor` and lead
  time, so not present at opening.
- `grain_header_20ft` - opening header (6.1 m, 8 kph, scope soybean,
  winter_wheat, oats, barley, canola, dry_bean).
- `corn_header_8row` - opening header (6.1 m, 8 kph, scope corn, corn_early,
  sorghum, sunflower).

Coupling paths only: `grain_truck_25t` (opening truck), bins/dryer, field
stone/lodging/moisture state, markets and the buyer gate.

Combine/header pairing is recorded separately: a combine is the power unit
(`order.machineId`), a header is a separately inventoried machine resolved by
`order.effectData.headerId`, `order.configuredHeaderId`, `machine.headerId` or
`machine.configure.headerId`; the catalog `equipmentId`, the fleet `machineId`
and the lot ids are distinct namespaces.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2` and `3` specified, not executed (no runtime) |
| Ruleset | `standard` declared; `resolveRunConfig` always resolves `realism_v1` |
| Opening scenario | canonical `standard` (`buildStartingState`) |
| Observability | `full` |
| Livestock detail | `herd` declared; `resolveLivestockDetail` defaults `individual` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for stored-lot/year memory |

No runtime was re-probed: no probe was authorized. No tests, lint, typecheck,
`lat check`, full checks or model providers were run.

## Evidence classes

- **source-verified** - read in current `src/farmbench/**` source for this audit.
- **committed-artifact** - `equipment.json`, the `lat.md/` design docs,
  `README.md`, `CHANGELOG.md`.
- **runtime-probed** - none. Runtime was not re-probed.
- **historical** - the prior reports in this folder; used only as leads.

Every material claim below carries one of these labels.

## Overall verdict

**Partially functional.**

Technical-support result: **partially functional**. The harvest machinery chain
is registered and many consequences settle: header/crop compatibility refusal,
combine-settings rotor loss and cracked-grain dockage, moisture/shatter loss,
grade/disease/sprout compounding, wear/breakdown/downtime, service, calibration,
cold exposure, lay-up, fire, repair, auction/sale and the buyer grade gate. On
the default `realism_v1` run, however, opening fields are zoned
(`scenario.ts#buildStartingState` attaches zones unconditionally) and zoned
harvest settlement (`crop-zone-commit.ts#settleZonedHarvest` -> `harvestZone`)
omits the acknowledged header-mismatch loss/dockage, rock-ingestion
repair/downtime, stone bruise dockage, grain-tank accrual and bin-full pause
that the whole-field path (`crop-completion-harvest.ts#applyHarvestCompletion`)
implements. Several seams are additionally unreachable: the opening combine has
no grain-tank capacity, no tool engages the rock trap, no caller records a
machine spill, and no caller records a combine grain-path cleanout.

Economic result: **partially functional**. Paid recoveries (repair, shop,
calibration, lay-up/unlay, drying, custom hire, auction/sale, collateral) are
priced and once-keyed, and buyer settlement consumes persisted lot quality.
But the omitted zoned-path losses over-value the same physical harvest compared
with the whole-field path, an acknowledged header mismatch is a free pass on
the default path, and the opening combine's unload economics cannot run at all.
NAV therefore over-states machinery/harvest consequences for identical
conditions on the default ruleset.

## Per-asset coverage matrix

Required concerns per asset (prompt section 2). "helper only" means the symbol
exists without a live caller and is not an implemented consequence.

| Concern | combine_class7 | combine_class9 | grain_header_20ft | corn_header_8row |
|---|---|---|---|---|
| Header mismatch | Refused at binding (`machineCapabilityVerdict`); priced only whole-field (`harvestToInventory` headerMismatch); zoned path unpriced | Same | Order-time scope gate (`headerMismatchAtOrder`, `headerCompatibilityForCrop`); override acknowledged (`mismatchOverride`) | Same |
| Rotor/cracked settings | `combineLossFromSettings` at completion (whole-field and zoned); Night `applyCombineLoss` is a no-op on already-stamped lots | Same | n/a (settings live on combine) | n/a |
| Rock/stones | Whole-field `rockIngestionOutcome` + `postHarvestLedger`; zoned path none; trap never engaged | Same | `headerBreakageHazard` on cutting hours | Same |
| Moisture/grade | `estimateHarvestMoisture`, `moistureCoupledHarvestLossPct`, `harvestGradeForCrop`, `effectiveGradeForLot` at outlets | Same | n/a | n/a |
| Tank/unload | No tank seam on opening unit (`scenario.ts`); `unloadGrainToolEntry` refuses; zoned path never accrues | Tank stamped on purchase; zoned path never accrues | n/a | n/a |
| Shared trucking | Haul orders, `truckDoubleBookingRefusal`, truck slots from fleet | Same | Header consumes no truck slot | Same |
| Cleaning/contamination | `clean_implement` refuses combine; grain-path cleanout helpers have no caller; storage pest/co-storage gates apply to lots | Same | `clean_implement` refuses header | Same |
| Worker safety | Operator qualification/fatigue/PPE gates; fire and pivot exposure; no header-specific injury gate | Same | Moving-header work is gated only through the combine's operator gates | Same |
| Paid repair | `repair_machine`, `manage_shop`, fire cleanup, maintenance | Same | Same | Same |
| Buyer refusal | `settledLotPriceCents`, `effectiveGradeForLot`, `storagePestBuyerGate` | Same | Lot-level gate | Lot-level gate |

## Highest-severity findings

- **High** - zoned (default) harvest skips acknowledged header-mismatch loss and
  dockage (F-04-11).
- **High** - zoned (default) harvest skips rock-ingestion repair/downtime and
  stone bruise dockage (F-04-12).
- Medium - zoned harvest skips tank accrual/bin-full; opening combine has no
  tank seam; spill seam has no trigger; grain-path cleanout is helper-only;
  unowned headers and configure-only headers evade gate/wear.

## Caveats

- No runtime evidence: gate statuses are source-derived, not probed.
- The 730-day and zoned variants are reasoned from source, not executed.
- Prior reports in this folder are historical leads; each prior finding was
  re-checked against current source (see `findings-and-fixes.md`).
