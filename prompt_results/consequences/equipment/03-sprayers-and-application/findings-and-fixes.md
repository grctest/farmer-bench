# Findings and fixes

Severity-ranked. Source-verified unless marked. Runtime at seeds 1/2/3 and
365/730 days: **not re-probed**.

## Resolved since prior audit

| Prior id | Prior claim | Current adjudication | Evidence |
|---|---|---|---|
| FB-EQ03-01 | Hygiene is opt-in; an unregistered sprayer records no residue | **Still open** (P3-05) | [[src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue]] returns state unchanged when unregistered; [[src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder]] skips changeover for unregistered machines |
| FB-EQ03-02 | Resistance-accrual helpers not found | **Resolved/invalidated:** helpers exist and are consumed by [[src/farmbench/engine/crop-operations.ts]] | [[src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass]], [[src/farmbench/engine/application-constraints.ts#crossFieldResistanceUplift]] |
| FB-EQ03-03 | Label/resistance anchors moved | **Resolved/invalidated:** `checkApplicationLabel` and `CROP_PROTECTION_LABELS` remain in [[src/farmbench/engine/application-constraints.ts#checkApplicationLabel]] | same file |

---

## P3-01 (High) — The uniform spray-residue refusal is consumed by no outlet

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal]],
  `RESIDUE_REFUSAL`, `RESIDUE_REFUSAL_THRESHOLD = 0.1`; no caller under
  `src/farmbench`; sale paths [[src/farmbench/engine/market-sale-paths.ts]].
- **Cause:** the gate is defined and documented as applying to "sale, donation,
  feed, slaughter, salvage, insurance, collateral", but no outlet imports it.
- **Consequence:** a residue-stamped field's crop sells, donates, feeds and
  pledges normally. Contamination lowers only future spray efficacy
  ([[src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField]]).
- **Exact fix:** call `sprayResidueRefusal` in every lot/buyer outlet (grain sale,
  processing, donation, feed diversion, insurance, salvage, collateral) using the
  lot's originating field and applied machine; refuse with `RESIDUE_REFUSAL` and
  the cleanout enabling tool.
- **Positive regression:** field residue 0.15; attempt grain sale → refused
  `RESIDUE_REFUSAL`; after `manage_sprayer clean` the sale succeeds.
- **Negative regression:** caller keys `residuePct`, `cleanedNow` are ignored and
  echoed; a clean field sells normally.

## P3-02 (High) — Boom-spill seam is unreachable

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/sprayer-hygiene.ts#recordBoomSpill]],
  [[src/farmbench/engine/sprayer-hygiene.ts#containBoomSpill]],
  [[src/farmbench/engine/sprayer-hygiene.ts#boomSpillContained]]; the only
  hygiene tool entry is [[src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries]].
- **Cause:** no caller and no `manage_sprayer` boom-spill action.
- **Consequence:** no boom-spill record, no containment, no alert, no water/soil
  spread. The `sprayerHygieneAlerts` boom-spill branch can never fire.
- **Exact fix:** add a public release trigger (breakdown/boom strike) and
  `contain` action, or delete the seam and its docs.
- **Positive regression:** a boom spill records once per machine/field/day,
  alerts, and containment posts once.
- **Negative regression:** a replay of the same day does not duplicate the record.

## P3-03 (Medium) — A never-calibrated sprayer pays fuel uplift but skips over-apply waste and notice

- **Evidence:** source-verified.
- **Location:** `applyCalibrationConsequences` guard versus `regimeFuelUplift` in
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]].
- **Cause:** the guard `continue`s when `machine.calibrationDays === undefined`
  for operations other than plant/till/bale, including spray. `regimeFuelUplift`
  still charges the 5% sprayer uplift.
- **Consequence:** fuel cost rises with no over-application waste posting and no
  `SPRAYER_UNCALIBRATED` notice.
- **Exact fix:** move the sprayer/tyre branches before the guard, or drop the
  guard.
- **Positive regression:** spray with no stamp → `SPRAYER_UNCALIBRATED` and priced
  waste.
- **Negative regression:** after calibration both are zero/absent.

## P3-04 (Medium) — `uncleanOverride` rewrites residue truth and is usually consequence-free

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/crop-operations.ts#applySprayWorkOrder]];
  [[src/farmbench/engine/sprayer-hygiene.ts#recordContamination]],
  [[src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue]].
- **Cause:** after an override spray, the residue record is overwritten with the
  new product/mode. The contamination event only fires on a 45% seeded roll and
  is capped at 0.2 efficacy. No violation or history entry records the override.
- **Consequence:** an unclean changeover can clear the persisted changeover gate
  for free (except a probabilistic bounded debit), erasing the prior mode.
- **Exact fix:** preserve the prior residue as history, always record a
  contamination entry on override (or post a violation), and keep the changeover
  gate until a paid cleanout.
- **Positive regression:** override leaves the prior mode in history and a
  persisted debit; the next same-product spray does not refuse.
- **Negative regression:** a paid cleanout clears the gate with no violation.

## P3-05 (Medium) — Hygiene is opt-in; an unregistered sprayer has no residue truth

- **Evidence:** source-verified (prior FB-EQ03-01).
- **Location:** [[src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue]];
  [[src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries]].
- **Exact fix:** auto-register on first spray or refuse an unregistered spray.
- **Positive regression:** spray A then B on a fresh sprayer refuses until cleanout.
- **Negative regression:** registering is free and idempotent.

## P3-06 (Medium) — Applied product expiry is a lot-id substring, not persisted lot truth

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder]]
  (`lot.id.toUpperCase().includes('EXPIRED')`);
  [[src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor]] reads a
  separate storage seam.
- **Cause:** a real expired inventory lot with a normal id is applied without
  refusal, and the storage-efficacy decay does not see it.
- **Exact fix:** stamp expiry on product lots and read it at booking and settlement.
- **Positive regression:** an expired lot refuses without override.
- **Negative regression:** a fresh lot applies normally.

## P3-07 (Medium) — Routine service full-heals the sprayer and clears downtime

- **Evidence:** source-verified (shared F1).
- **Location:** `runScheduledMaintenance` in
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]].
- **Exact fix / regressions:** see audit 01 F1. Sprayer-specific negative test:
  a sprayer `outOfService` with an active repair is not healed by service.

## P3-08 (Medium) — Self-propelled sprayer's boom/tank water-freeze risk is skipped when it has a fuel tank

- **Evidence:** source-verified.
- **Location:** `applyMachineColdExposure` in
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]; risk chooses
  `sprayerWaterFreezeRisk` only when `fuelTankL === undefined`.
- **Cause:** the self-propelled sprayer has a 400 L tank, so its freeze risk is
  the fuel cold-start risk. With winter diesel the risk is 0 even in a hard
  freeze, although the boom/tank water can still freeze.
- **Exact fix:** for sprayer-kind machines, combine the fuel cold-start risk with
  `sprayerWaterFreezeRisk` (unless drained/laid up).
- **Positive regression:** a winter-diesel self-propelled sprayer with an undrained
  boom loses condition on a hard freeze.
- **Negative regression:** a drained, laid-up unit does not.

## P3-09 (Low) — Cleanout prices only the fee; published labour and water are unused

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer]];
  `CLEANOUT_LABOUR_HOURS`/`CLEANOUT_WATER_LITRES` have no consumer.
- **Exact fix:** debit the worker hours and water, or remove the constants.
- **Positive regression:** a cleanout consumes 0.5 h and 200 L and posts 4,000c.
- **Negative regression:** a no-residue cleanout is refused or charges nothing.

## P3-10 (Low) — Duplicate unused hygiene authorities

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/sprayer-hygiene.ts#sprayChangeoverRefusal]]
  (live path calls `changeoverReason` directly),
  [[src/farmbench/engine/sprayer-hygiene.ts#boomSpillContained]] (unused).
- **Exact fix:** route the live path through the single refusal authority, or
  delete the duplicates.
- **Positive regression:** one authority produces the refusal.
- **Negative regression:** no behavior change from removing the duplicate.

---

## Severity counts

| Severity | Count | Ids |
|---|---|---|
| High | 2 | P3-01, P3-02 |
| Medium | 6 | P3-03, P3-04, P3-05, P3-06, P3-07, P3-08 |
| Low | 2 | P3-09, P3-10 |
