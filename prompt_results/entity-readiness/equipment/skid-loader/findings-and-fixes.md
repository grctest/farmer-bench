# Findings and fixes — skid loader (`skid_loader`)

All findings are **source-verified** against current `src/farmbench/**` read during this audit. No runtime probe was authorized; no success claim is made. Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc/helper drift.

| ID | Severity | Finding |
|---|---|---|
| config-obs | Medium | Configured state is written but not published by `get_machinery_status` |
| struct-spread | Medium | Structure repair requires a completed loader construct order but not the loader's condition |
| odom-drift | Low | Design doc says the 500 km odometer is realism-only; source runs it in every ruleset |
| auction-fee | Low | The 7,500¢ fee is charged on a failed settlement, not when relisting |

## config-obs — Medium — Configured state is written but not published by `get_machinery_status`

**Evidence.** `configure_machine` persists `configure.{attachmentId,headerId,implementWeightKg,installedOptions,ballastKg,tyrePressureKpa}` (`tools/registry/machinery-configure.ts:500-535`), but the status projection at `tools/registry/machinery.ts:760-855` exposes only `attachmentId`/`headerId` and the catalog `payloadTons` (`:836-839`); `configure` and `installedOptions` are absent. An agent cannot read back the trailer/ballast/option state it paid for.

**Impact.** Configured state is written but not published by `get_machinery_status`. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Add `configure: machine.configure ?? null` and `installedOptions: machine.configure?.installedOptions ?? []` to the `get_machinery_status` data map at `tools/registry/machinery.ts:828-855`; add the same keys to the observation view in `engine/observe.ts`.

**Positive regression.** A configured unit reports its exact persisted `configure` block and `installedOptions` on the next status call.

**Negative regression.** An unconfigured unit reports `configure:null` and `installedOptions:[]`; a forged caller label never changes the persisted values.

## struct-spread — Medium — Structure repair requires a completed loader construct order but not the loader's condition

**Evidence.** `tools/registry/machinery-repair.ts:445-470` accepts any `construct`-capable machine named by `structure.lastConstructMachineId` and checks only that its catalog row includes `construct`; it does not require the machine to be serviceable at repair time, and `stormDamagePct` is only reduced proportionally (`:500-520`) rather than capped at 40%. The published 40% storm cap lives in `engine/infrastructure-assets.ts` and is not consulted here.

**Impact.** Structure repair requires a completed loader construct order but not the loader's condition. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** In `repairStructureToolEntry`, verify `bulkTankServiceable`-style delivery/ground/out-of-service gates for `constructMachine` and clamp `stormDamagePct` to the published `STRUCTURE_STORM_DAMAGE_CAP_PCT` before the condition write.

**Positive regression.** A structure repaired by a delivered, serviceable skid loader loses storm damage down to the published cap and its resale is recomputed from the stable basis.

**Negative regression.** A construct order bound to a grounded or undelivered loader cannot be used to restore a structure; no condition or NAV changes.

## odom-drift — Low — Design doc says the 500 km odometer is realism-only; source runs it in every ruleset

**Evidence.** `lat.md/machinery-labor.md:15,60` state `applyMachineOdometer` remains `realism_v1`-only. Source `engine/machinery-system.ts:518-522` calls `applyMachineOdometer` at every Night tick and `:1460-1485` has no ruleset gate, so `accumulateMachineOdometerKm` (`engine/machinery.ts:1788-1801`) stamps `odometerKm` under `standard` too.

**Impact.** Design doc says the 500 km odometer is realism-only; source runs it in every ruleset. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Update the two prose lines in `lat.md/machinery-labor.md` to match the live Night pass; no source change is needed because the wider accumulation is what makes the advertised 500 km clock reachable.

**Positive regression.** A `standard` run with 50 field-work hours reports `odometerKm≈500` and `machineServiceOverdue` true.

**Negative regression.** A zero-work season reports no odometer seam and no phantom service notice.

## auction-fee — Low — The 7,500¢ fee is charged on a failed settlement, not when relisting

**Evidence.** The prompt text says `relist_machine_auction` charges 7,500¢. Source `tools/registry/machinery-auction.ts:222-246` posts `AUCTION_RELIST_COST_CENTS` in the `reserve_not_met` branch of `settle_machine_auction`; `relist_machine_auction` (`:369+`) explicitly posts nothing, matching `lat.md/machinery-labor.md:60`. The economic amount is still charged once per failed sale, but at a different action.

**Impact.** The 7,500¢ fee is charged on a failed settlement, not when relisting. This is a source-derived defect; its runtime magnitude was not probed.

**Fix (exact symbols).** Keep the source behaviour and correct the prompt/design wording; if the prompt is authoritative, move the posting from `:222-246` to the relist handler and add a `feeAlreadyPaid` guard.

**Positive regression.** A reserve-failing auction debits exactly 7,500¢ once and a subsequent `relist_machine_auction` debits 0¢.

**Negative regression.** A successful first auction posts no 7,500¢ charge at any point.
