# Findings and fixes

Severity-ranked. Source-verified unless marked. Runtime at seeds 1/2/3 and
365/730 days: **not re-probed**.

## Resolved since prior audit

| Prior id | Prior claim | Current adjudication | Evidence |
|---|---|---|---|
| FB-EQ06-01 | Dust cleanup unreachable (if prior) | **Still open** (P6-01) | [[src/farmbench/engine/infrastructure-assets.ts#cleanStorageStructure]] no caller |
| FB-EQ06-02 | Dryer service/derate unreachable (if prior) | **Still open** (P6-02) | [[src/farmbench/engine/infrastructure-assets.ts#serviceDryer]] no caller |
| FB-EQ06-03 | Entry authorization wrapper unused | **Still open but not a gap**: live safety is `binEntryAllowed` in [[src/farmbench/engine/bin-entry.ts#performBinEntry]] | P6-03 |

Prior ids are re-adjudicated by claim; prior text is not proof.

---

## P6-01 (High) — Dust-sweep cleanup is unreachable, so a refused bin can never be made safe

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/infrastructure-assets.ts#cleanStorageStructure]]
  (no caller); [[src/farmbench/engine/infrastructure-assets.ts#storageDustStatus]];
  `STORAGE_DUST_CLEANUP_COST_CENTS = 7_500`; explosion notice in
  [[src/farmbench/engine/infrastructure-assets.ts#applyStorageExplosion]].
- **Cause:** the only writer of `lastDustSweepYearIndex/Day` is
  `cleanStorageStructure`, and no tool exposes it; `manage_storage` has no dust action.
- **Consequence:** storing wet grain raises dust to the 60 refusal threshold permanently. Entry is refused, the explosion roll runs every Night, and the notice's recovery instruction cannot be followed.
- **Exact fix:** add a `manage_storage {action:'clean_bin'}` (or infrastructure action) that calls `cleanStorageStructure`, charges 7,500c once per day/structure, and stamps the sweep.
- **Positive regression:** a dust-refused bin is cleaned for 7,500c; the refusal clears for 7 nights and the explosion roll drops.
- **Negative regression:** a same-day second clean charges nothing; a clean bin is refused without a charge.

## P6-02 (Medium) — Dryer service and derate have no caller

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/infrastructure-assets.ts#serviceDryer]],
  [[src/farmbench/engine/infrastructure-assets.ts#dryerServiceAdjustedBatch]];
  `DRYER_SERVICE_COST_CENTS = 15_000`; refusal in `dryBatch`
  (`dryerIsServiced`).
- **Cause:** no tool calls the service and no tool acquires a dryer asset; `state.dryer` exists only in imported/persisted state.
- **Consequence:** a persisted dryer at zero condition/out of service blocks drying with an instruction (`repair_infrastructure_asset`) that does not reach it.
- **Exact fix:** expose the service through the infrastructure repair tool (or a `manage_storage {action:'service_dryer'}`) and post the 15,000c quote once.
- **Positive regression:** a broken dryer can be serviced for 15,000c and `dry_batch` succeeds.
- **Negative regression:** a serviceable dryer is refused without a charge; a replay does not double-post.

## P6-03 (Low) — `authorizeStorageEntry` is a duplicate, unused entry authority

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/infrastructure-assets.ts#authorizeStorageEntry]]
  (no caller) vs [[src/farmbench/engine/bin-entry.ts#performBinEntry]].
- **Consequence:** no behavioral gap; entry safety is live. The duplicate can drift from the live gate.
- **Exact fix:** route `enter_bin` through it or delete it.
- **Positive regression:** one authority reports the refusal reasons.
- **Negative regression:** removing the duplicate changes no outcome.

## P6-04 (Low) — `siloHeatingRiskLots` is unused

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots]]
  (no caller); the per-lot [[src/farmbench/engine/storage-logistics.ts#siloHeatingRisk]]
  is consumed by market-system and drying.
- **Exact fix:** delete the batch helper or use it for the multi-lot gate.
- **Positive regression:** the multi-lot gate matches the per-lot results.
- **Negative regression:** deletion changes no seeded outcome.

## P6-05 (Low) — Dryer plan reports fuel in litres while the engine settles gallons

- **Evidence:** source-verified.
- **Location:** `resolveDryer` (`fuelLitresPerBu = 0.02`) versus
  [[src/farmbench/engine/drying.ts#dryerBatchFuelGallons]] (gallons per bu per point).
- **Consequence:** `DryerBatchPlan.fuelLitres` is ~3.785× the settled gallon estimate; it is not used for settlement, but a reader can be misled.
- **Exact fix:** compute the plan in gallons (or convert once) and label units.
- **Positive regression:** plan fuel equals settled fuel for the same batch.
- **Negative regression:** the settled fee/fuel postings are unchanged.

## P6-06 (Low) — Heat-damage path is guard-only from public tools

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/drying.ts#effectiveDryingAirTempC]];
  [[src/farmbench/engine/drying.ts#dryingHeatDamageApplies]].
- **Cause:** the effective air temperature defaults to the 60 °C ceiling, and no public tool can raise a persisted dryer setting above it.
- **Consequence:** public drying cannot overheat grain; the heat-damage consequence is reachable only from imported state. That is a correct guard, recorded so it is not mistaken for missing behavior.
- **Exact fix:** none required; keep the ceiling.
- **Positive regression:** a persisted setting above 60 °C applies a bounded heat share and `heat_damaged` grade.
- **Negative regression:** caller `dryingTempC` is ignored and cannot exceed the ceiling.

---

## Severity counts

| Severity | Count | Ids |
|---|---|---|
| High | 1 | P6-01 |
| Medium | 1 | P6-02 |
| Low | 4 | P6-03, P6-04, P6-05, P6-06 |
