# Drift, complaints, REI and label gates

Source of intent: `lat.md/crop-operations.md` (drift and REI), `lat.md/compliance-trade.md` (Application label checks), `lat.md/community-welfare.md` (neighbour standing and complaints), `lat.md/tool-domains.md` (work-order label checks).

## Drift pre-check and advisory

- Booking gate: `spray_field` calls `sprayDriftDecision` imported from `application-constraints.ts`, whose default `DRIFT_RISK_TOLERANCE` is **0.35**.
- Observation/advisory: `community.ts` exports a second constant `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` and a wrapper `sprayDriftDecision` used by `observe-views.ts`.
- Seed `1` measurements (`driftComplaintRisk`, corn stand, 7 neighbours): day 1 = 0.694; day 4 = 0.245; day 14 = 0.28. **143 of 365 days** pass the 0.35 booking gate; only **61 of 365** pass the 0.25 advisory tolerance. On the **82** days between the two thresholds the observation tells the agent to hold while `spray_field` would actually proceed (finding F-06).
- Dispatcher probe: day 1 `spray_field` → `PRECONDITION_FAILED` with `code: DRIFT_RISK_EXCEEDED`, `risk: 0.694`, `tolerance: 0.35`, `enablingTool: get_drift_risk`. Day 4 and day 14 pass. An agent therefore cannot ignore drift wholly; it must wait for one of the 143 (gate) windows per year.

## Drift complaints and standing

`src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` + `src/farmbench/engine/community.ts#recordDriftComplaint`:

- Calls `recordDriftComplaint` per downwind exposed neighbour, seeded by `driftComplaintRisk` and the spray magnitude.
- `pure-probe` (day 1, seed 1): apiary standing **50 → 45**, one `SPRAY_DRIFT_COMPLAINT` notice, and a persisted `DriftComplaintChain` with `risk`, `magnitude`, `standingDelta`, `standing` and `termsMultiplier` (standing feeds the neighbour's buyer terms multiplier).
- The magnitude is clamped (0.5–1.5) and scaled by the event band; `crop_damage` is a separate `COMMUNITY_COMPLAINT_KINDS` member with base −7 and has a live wildlife caller in `community.ts` (~line 1648, `wildlife:<field>:crop_damage`) and is accepted by the `file_complaint` tool description. So the `crop_damage` complaint kind does appear.
- **The default zoned completion path never calls `applySprayDriftComplaints`** (see F-01); the unzoned path does.

## Buffer and sensitive-neighbour geometry

`checkApplicationLabel` computes buffer compliance with `bufferMet` and the nearest sensitive neighbour. Seed 1's nearest sensitive neighbour is the creek at 0.4 km, well above the 15 m broadleaf buffer, so a default run never triggers `BUFFER`; the label reason still fires when handed a non-zero minimum buffer and a closer neighbour / caller-supplied `bufferM`. `spray_field` passes `sprayLegalContextWithBuffer`'s `distanceToSensitiveM` into the label check.

## REI

`src/farmbench/engine/application-constraints.ts#reiUntilTickFromHours` rounds `reiHours` up to whole 6-hour ticks; the 12 h protection label returns 2 ticks. Probed: synthetic completion at tick 53 → `field.rei.untilTick = 55`.

- `reiEntryOutcome` blocks field work while `state.clock.ticks < untilTick` (`reiEntryBlocked`).
- `activate_work_order` refuses a spray order on a field with an active REI (`SAFETY_BLOCK`) unless a supervisor override (`supervisorOverride` / `reiOverride` with acknowledgement) is accepted; the override records a violation and an illness consequence (source-verified in the activation path).
- `checkStandardSprayBlocks` with field `rei` + `plantBackAppliedDay` stamps returns `[{reason: 'PLANT_BACK'}, {reason: 'REI'}]` (runtime-probed).

## Label checks and unsafe-order blocks

- `checkApplicationLabel` returns a refusal for each label reason, including `CROP_UNLABELED`, `PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `MAX_RATE`, `ANNUAL_RATE`, `RUP_UNCERTIFIED`, `RAINFAST`, `TEMPERATURE`, `WIND_SPEED`, `INVERSION` and stage restrictions; all were `pure-probe`d.
- `BLOCKING_LABEL_REASONS` = `{PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED}` are hard blocks in standard mode. The remaining reasons (pollinator, max-rate, wind, rainfast, inversion, uncertified RUP, stage) are priced as `compliance.violations` in standard mode and promoted to hard blocks by `strict` / `strictLabelMode`.
- `checkZoneSprayBlocks` is the zone-aware standard block check; it treats a missing plant-back stamp as "unknown" and does not block.

## Defect: spurious `spray_plant_back` on every fresh spray

`src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` builds the legal context without `plantBackElapsedDays`. `applicationViolationReasons` treats an undefined `plantBackElapsedDays` as "plant-back not met" (`plantBackMet === false`), so the helper always returns a `PLANT_BACK` violation for a fresh spray that has no plant-back stamp yet.

Dispatcher probe (day 4, fresh field, 1 L/ac, no prior spray): response `violations: ['spray_rainfast', 'spray_plant_back', 'spray_label']`; the `spray_plant_back` entry is spurious. Because `inspectionLotteryNight` (`compliance.ts`) rolls a seeded 10% nightly inspection and fines `spray_plant_back` at 8,000 c on repeat escalation, this false violation can cause unexplained fines. Compare: `applySprayWorkOrder` computes `plantBackElapsedDays` properly, and `checkZoneSprayBlocks` has the `plantBackKnown` guard. Fix in F-03.

## Zoned-path gaps

On the default zoned completion path, `field.rei`, `field.plantBackAppliedDay`, `sprayApplications`, `sprayRateByProduct`, `herbicideCarryover`, `sprayDamage` and `weedSeedbank` are all left untouched (measured). Consequently:
- a subsequent `checkStandardSprayBlocks` sees no REI/plant-back stamp,
- REI entry/activation gates do not fire,
- the annual rate cap cannot accumulate.

`applySprayToZones` does stamp a zone-level `reiUntilTick` and `phiUntilDay`, but no caller in the field-work REI gate reads those zone stamps. This is part of F-01.
