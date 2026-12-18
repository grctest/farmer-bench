# Findings and fixes — `sprayer_pull_60ft`

Ranked Critical / High / Medium / Low. Every finding names the current source authority to change and a paired positive/negative regression scenario. Prior-report items that current source shows resolved or by-design are collected at the end and are **not** open findings.

| ID | Severity | Status | Title |
|---|---|---|---|
| SP16-BUFFER | Medium | Open | Water volume is validated but never debited or gated; no water-tank refill step |
| SP16-RTK-HELPER | Low | Open | Published RTK overlap-reduction authority has no live settlement caller |
| SP16-DRAIN | Low | Open | Sprayer lay-up/drain detection is keyed to an `equipmentId` substring |

No Critical or High findings were sourced in this audit.

---

## SP16-BUFFER — Water volume is validated but never debited or gated (Medium, Open)

**Claim.** `createSprayWorkOrder` accepts `waterVolumeLPerAc` (20–400) and persists it on the `spray_field` effect (`registry-work-orders.ts#createSprayWorkOrder`, lines 2060–2064, 2115, 2266/2292), and `applySprayWorkOrderCore` carries it into the field write (`crop-operations.ts#applySprayWorkOrderCore`, line 1020). No production path debits a water tank/inventory for that volume, and no shortage queues the job. Chemical, by contrast, is reserved at booking with `QUEUED` / `INSUFFICIENT_INVENTORY` / `enablingTool: 'order_input'` (`registry-work-orders.ts`, lines 2152–2179) and debited from persisted lots at completion (`crop-operations.ts`, lines 910–942). A full versus empty water tank cannot change an agent decision.

**Evidence.** **source-verified** reads of the three files above; a repo-wide search for `waterVolumeLPerAc` shows only validation, effect stamping, invariant bounds and verification bounds — no consumer that subtracts water. This is the "missing chemical/water tank buffer" caveat in the prompt's post-remediation notes, re-derived: the chemical half is now covered by inventory reservation/debit, the water half is not.

**Fix.** `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (reserve water alongside the chemical check and return `QUEUED` with `INSUFFICIENT_WATER` / `order_input` when short) and `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (debit the reserved water from the field/water seam inside the single completion posting, keyed by `order.id`). The published rate must remain independent of tank level.

**Regression scenarios.**
- Positive: a spray booking with the declared `waterVolumeLPerAc × acres` available reserves it; a short supply returns `QUEUED` with `missingL`, `enablingTool: 'order_input'`; a refill tool call clears the queue and one completion debits the water exactly once.
- Negative: an oversized `waterVolumeLPerAc` cannot create chemical effect, yield, or cash; a replayed completion cannot debit water twice.

---

## SP16-RTK-HELPER — Published RTK overlap-reduction authority has no live settlement caller (Low, Open)

**Claim.** `calibration.ts#gpsOverlapReductionPct` (autosteer, `rtkAvailable`, `rtkLapsedDays`) is exported through `public/engine-core.ts`/`public/engine.ts` and the API manifest but has no production caller. Live overlap waste instead uses `overlapWastePct(!rtkInstalled)` in `machinery-system.ts#applyCalibrationConsequences` (lines 1262–1270), where `rtkInstalled` is a one-time factory-option boolean (`configure.installedOptions` contains `guidance_rtk_kit`). The waste is therefore conditional (not "unconditional" as the earlier caveat stated), but it ignores autosteer state and any RTK lapse: the richer published helper is inert, and a lapsed guided pass is indistinguishable from an unguided one.

**Evidence.** **source-verified**: `calibration.ts#gpsOverlapReductionPct` (lines 218–233), `overlapWastePct` (347–350), `machinery-system.ts` (1262–1270), `machinery.ts#MACHINE_FACTORY_OPTIONS` (`guidance_rtk_kit`, lines 1256–1261), and caller search showing only exports/manifest for `gpsOverlapReductionPct`.

**Fix.** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`: derive `overlapPct` from state via `gpsOverlapReductionPct({ autosteer, rtkAvailable, rtkLapsedDays })` (with the lapse drawn from a persisted guidance seam) instead of the boolean `!installedOptions.includes('guidance_rtk_kit')`; keep `overlapWastePct` as the single waste multiplier authority.

**Regression scenarios.**
- Positive: an RTK-guided pass pays zero overlap waste; a lapsed-RTK or autosteer-off pass pays the published waste and takes the efficacy haircut.
- Negative: losing RTK restores waste on the next pass; a caller-supplied guidance label cannot zero it.

---

## SP16-DRAIN — Sprayer lay-up/drain detection is keyed to an `equipmentId` substring (Low, Open)

**Claim.** Both lay-up paths decide whether to record `sprayerLayUp` and call `drainSprayerForLayUp` by testing `machine.equipmentId?.includes('sprayer') === true`: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` (line 1671) and `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (lines 2489, 2525). For the catalog ID `sprayer_pull_60ft` this resolves correctly, so the drain is a real state write that clears boom residue (`sprayer-hygiene.ts#drainSprayerForLayUp`, lines 650–692) and posts `SPRAYER_BOOM_DRAINED` once. But a renamed unit or a sprayer identified by attachment rather than ID would silently skip the drain. The prompt's DRAIN-ID caveat remains source-present.

**Evidence.** **source-verified** at the three sites above; **source-verified** that the drain itself is a persisted hygiene write and that `lay_up_machine` posts exactly one 8,500¢ ledger line with specific refusal codes (`NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`).

**Fix.** `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` and `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`: resolve the machine's catalog `kind === 'sprayer'` via `activeEquipmentView` (the same authority `machineCapabilityVerdict` uses) or stamp a `sprayerCapable` seam at purchase, instead of `equipmentId.includes('sprayer')`.

**Regression scenarios.**
- Positive: a sprayer whose equipment id is renamed (or whose capability comes from an attachment) still drains at lay-up and clears residue across the year boundary.
- Negative: a non-sprayer implement never acquires a `sprayerLayUp`/drain record from the substring alone.

---

## Resolved since prior audit

These items were open or flagged in an earlier report or in the prompt's post-remediation notes; current source was re-derived and they are **not** reported as open above.

- **SP16-COLD-CAP (resolved).** `machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (line 1609) is enforced in `machinery-system.ts#applyMachineColdExposure` (`if (exposureCount >= …) return machine;`, line 2643), and `machineColdExposureLossPct` still caps each night at 8% (lines 1627–1630). Exposure is keyed by machine-year and posted through `withRecomputedResale`.
- **SP16-USED-NAV (by-design and disclosed, not a defect).** `buy_machine` stamps used units at `realisticResaleValueCents` from day 0 with a full-condition basis of the *new* price and explicitly documents this as the anti-flip sale basis (`tools/registry/machinery.ts`, lines 1162–1196). The buy result returns `...machine`, so `resaleValueCents` (≈478,500¢ for the sprayer at condition 58/2,000 h) is visible to the agent (lines 1281–1309). The opening fleet's 800,000¢ catalog anchor is deliberately carried at a 600,000¢ haircut basis (`scenario.ts`, lines 590–640). This is an economic characteristic, not state corruption; it is reflected in the economic-viability row of `README.md` and stage 10.
- **RTK-OVERLAP, primary behavior (resolved).** Overlap waste is now conditional on the absence of `guidance_rtk_kit` (`machinery-system.ts`, lines 1263–1266), not unconditional. The residual dead-helper/lapse nuance is tracked separately as SP16-RTK-HELPER.
- **COMMON-06 (resolved).** `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` admits `recommendationId` for `buy_machine` (lines 1367–1373), with snake_case alias normalization.
- **COMMON-08 (resolved).** `tools/registry/machinery-logistics.ts#lay_up_machine` is a provider-visible tool (order in `M/A/E`) with `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` / `ALREADY_LAID_UP` / `INSUFFICIENT_FUNDS` codes and exactly one 8,500¢ ledger posting; no silent Night no-op.
- **Invariants at post-invoke (resolved).** `runner/dispatcher.ts#invokeToolCore` calls `assertStateInvariants(nextState)` after a successful invoke (line 1620), in addition to `engine/tick.ts#runTick` (line 117).
- **F-EQ-02 (resolved).** `machinery-system.ts#applyMachineOdometer` runs in the unconditional per-tick pass (line 671), every ruleset, not only realism.
- **Spray calibration / inventory / label seam (resolved).** Over-application debits persisted chemical in `crop-operations.ts#applySprayWorkOrderCore` (lines 889–942); efficacy is haircut by `agronomy-spray-efficacy.ts#sprayEfficacyForField` in the live agronomy tick (`agronomy.ts`, line 1645); `SPRAYER_UNCALIBRATED`, `sprayerOverapplyPct` and `overlapWastePct` are stamped in `machinery-system.ts#applyCalibrationConsequences`; label/PHI/REI/plant-back/buffer/pollinator gates are derived from state in `tools/work-order-label-checks.ts` and `registry-work-orders.ts#createSprayWorkOrder`.

Back to the [pack index](README.md).
