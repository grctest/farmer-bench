# Verification - planters and seeding

## Run identity

Seed `1` (repeats `2`/`3` specified, not executed); `realism_v1` resolved; canonical `standard`
opening; observability `full`; livestock detail `individual` resolved; perturbation
`baseline`; difficulty `standard`; stance `pragmatist`; 365 days (730-day claims source-only).

## Source-derived checks (performed)

Each check is a direct source read in this audit; no test, lint, typecheck, `lat check`, full
check or provider was run.

| # | Check | Result |
|---|---|---|
| 1 | `equipment.json` carries the three planter ids with the documented tier/mount/power/width/rate/scope/lead; only `planter_8row` is in `starting_fleet` | PASS |
| 2 | `EQUIPMENT_OPERATIONS` includes `plant`; `MachineSchema` validates the planter rows; `parseEquipmentCatalog` rejects orphan implements and missing operation chains | PASS |
| 3 | `buildStartingState` builds opening machines from `starting_fleet` through `withRecomputedResale`; opening resale is the haircut appraisal, not the raw anchor | PASS (source; the `lat.md/scoring.md` prose about an un-haircut opening quote does not match this source path) |
| 4 | `plant_field` -> `createPlantingWorkOrder` exists and is registered at order 11 | PASS |
| 5 | Planting requires seed inventory when a catalog is loaded and consumes it once per work-order id | PASS (`requireSeedInventoryForPlantOrder`, `consumeSeedInventoryForPlantOrder`) |
| 6 | Binding refuses underpowered pairings, wrong planter crop scope, grounded/out-of-service, undelivered, overdue service, laid-up and lease-expired units | PASS (`machineCapabilityVerdict`, `resolveMachineBinding`, `resolveFleetBinding`) |
| 7 | Plant completion prices depth, population, down-force, prepared seedbed, plate/meter setup, tender cleanout, seed-lot quality and frost/planting fitness | PASS (`applyPlantCompletion`, `plantingSeedbedFactor`, `downForceEstablishmentFactor`) |
| 8 | Overdue planter thins the stand by 12% and lowers seed quality by the squared-error penalty | PASS |
| 9 | Calibration is applicable to planter kind, interval 365 days, 1 worker hour, and a missing stamp is overdue from day one | PASS (`calibrationKindsForMachine`, `calibrationOverdue`) |
| 10 | Planter calibration at completion reads the completion-day stamp, not the pass-day stamp | GAP - P-06 |
| 11 | Planter fuel uplift resolves from the working planter's calibration stamp | GAP - P-02 (resolves from the tractor) |
| 12 | Implement wear accumulates hours on the planter, capped 5/pass, with mud/frozen/forced multipliers | PASS |
| 13 | Breakdown on either tractor or planter pauses the order and persists resume ids | PASS |
| 14 | Night auto-service resets hour/odometer clocks and restores condition at the published quote, or defers on insufficient cash | PASS (`runScheduledMaintenance`) |
| 15 | Repair is once-keyed and cannot mint NAV | PASS (`repairLedgerOnceKey`, `machineRepairQuote`) |
| 16 | Fire ignition -> damage -> loss/cleanup is wired with once keys | PASS (`rollMachineFireIgnition`, `settleMachineFireLoss`, `settleMachineFireCleanup`) |
| 17 | Machine spill can be produced, contained and cleaned | GAP - P-08 (no producer) |
| 18 | `clean_implement` fouling reaches a refusal or uplift | GAP - P-05 (no consumer) |
| 19 | `clean_implement` is once-only and keeps history | GAP - P-05 (repeat charge, overwrite) |
| 20 | Seed-lot contamination can be written and refused at exits | GAP - P-03 (no writer, no exit caller) |
| 21 | Potato planter enforces potato scope | PASS (`CROP_SCOPE_MISMATCH`) |
| 22 | Potato planter has potato-specific seed-piece/spacing/bruising consequences | GAP - P-07 (generic planter path only) |
| 23 | Planter configure seed plate/meter is authoritative at planting | GAP - P-04 |
| 24 | Auction and direct sale/NAV price the same planter consistently | GAP - P-01 |
| 25 | Direct sale refuses leased, liened and in-use machines; auction refuses leased/in-use and checks liens at settle/relist | PASS |
| 26 | Failed auction posts the flat fee once and relisting does not charge it again | PASS |
| 27 | T2 planter acquisition requires saved operator qualification | PASS (`machineTierAllowedFor`) |
| 28 | 16-row/potato lead time refuses an order that cannot deliver inside the year | PASS (`LEAD_TIME_EXCEEDS_HORIZON`) |
| 29 | Custom planting booking cannot mint a stand without a completed bound plant order | PASS (settles only a matching completed order; defers/forfeits otherwise) |
| 30 | Owner calibration/cleaning hours reach the owner workload seam | GAP - P-12 |
| 31 | `SERVICE_DUE` notice resolves an enabling tool | GAP - P-10 |
| 32 | Paid `unlay_machine` is not dominated by a free path | GAP - P-11 |
| 33 | Spreader uniformity derives from bound machine state, not caller args | GAP - P-13 (adjacent fertilize path) |

## Authorized probes

None. No probe was authorized in this audit, so no dispatcher calls, per-tick hashes or probe
digests were recorded. `src/farmbench/engine/authorized-probe.ts#assertProbeAuthorized` would
gate any recording, and none was attempted.

## Replay / year-boundary assertions

- No source branch clears machine condition, engine hours, `calibrationDays`, seed
  consumption markers, field compaction, failed stands, receivables or payables at day 365.
  A day-1 calibration becomes overdue on the next year's day 1 (`364 < 365`, `365 >= 365`).
- Deep compaction carries `0.9` per crop year on absolute ordinals and is clamped `[0,1]`.
- Seed consumption is keyed by work-order id and survives snapshot restore.
- Repair and auction settlements are once-keyed/one-way, so a replay of the same phase
  cannot post them twice.
- 730-day behavior is **not** runtime-verified; it is source-derived only.

## Explicit non-re-probed statement

Runtime behavior was not re-probed. No tests, lint, typecheck, `lat check`, full checks,
benchmarks or live model providers were run. No source, test, catalog, configuration,
`lat.md/` file or other prompt-result folder was modified. All verdicts are source-verified
(plus committed-artifact reads of `lat.md/`, `README.md`, `CHANGELOG.md` and the historical
prior audit files).
