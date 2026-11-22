# Stage 4 — Damage

Is swath intensity converted into real stand damage via a hail damage factor, with harder-hit fields losing more? **Real state mutation occurs**, but the stage-weighted damage factor the docs advertise is dead code, and the decisive young-stand kill ignores intensity entirely.

## What works

- On an active hail day, the per-field hail term is folded into `physicalQualityRaw` as `1 - 0.5 * hailDamageForField({ regionalIntensity: 1, swathIntensity: max(0.35, hailSwathIntensity(...)) })` (`src/farmbench/engine/agronomy.ts:1002-1017`). The result is clamped to [0,1] at `:1019` and passed as `physicalQuality` into `advanceFieldCrop` (`:1136-1152`), which folds it into `dailyQualityProduct` → `cumulativeQuality`.
- Kill gates are real: hail-active stands in `emergence` or `vegetative` are set to `stage:'failed'`, `dailyQuality:0`, `cumulativeQuality` capped at 0.02, with `deathCause:'hail'` (`agronomy.ts:1027-1071,1109-1123`). `deathCause` is a published field on stands (`src/farmbench/engine/phenology.ts:37-38`).
- Legacy crop zones have their own hail kill branch (`src/farmbench/engine/crop-zones.ts:487`), so realism-zone stands also receive a hail death cause.
- Harvest settlement consumes the accumulated quality: `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`src/farmbench/engine/crop-completion.ts:786-788`), so the hail quality haircut reaches bushels. [[lat.md/crops#Yield and harvest]]

## What is broken or missing for an AI agent

- **F-01 — the young-stand kill is binary, not swath-driven.** `else if (hailActive && (field.cropStand.stage === 'emergence' || field.cropStand.stage === 'vegetative')) { failedStand = true; killCause = 'hail'; }` (`agronomy.ts:1064-1071`) has no swath-intensity term. Every emergence/vegetative stand on every field dies on any active hail day, including out-of-band fields that the 0.35 floor was already penalising. Harder-hit fields do not lose more stands; they all lose the whole stand. This is the single largest break in the persona's loop.
- **F-04 — the documented stage-weighted damage factor is dead.** `hailDamageFactor` (`src/farmbench/engine/yield.ts:313-332`) encodes the intended agronomy — stage weights planted 0.3, emergence 0.85, vegetative 0.7, flowering 0.6, grain_fill 0.45, mature 0.25 — and [[lat.md/crops#Yield and harvest]] lists it among live 0–1 yield multipliers. Caller trace: **no production caller**; only `tests/unit/engine/agronomy-environment-depth.test.ts:83,168-169,316-317,628`. The live agronomy path never consults stand stage for hail quality damage; it applies the same flat `0.5 *` coefficient to all stages. So "young tissue can be killed, grain is knocked out" is true only for the binary kill, not for a graded damage curve.
- **F-02/F-08 downstream** — because the quality term starts from `max(0.35, swathIntensity)` and `regionalIntensity: 1` (`agronomy.ts:1006-1008`), the damage magnitude ranges only ~0.175–0.5 of physical quality, and the spatial signal is compressed.
- **No persisted damage record.** No `hailDamagePct`, `hailSwathIntensity01`, or hail event id is written onto the stand or field (compare `deathCause` which *is* written). The only durable hail trace is `stage:'failed', deathCause:'hail'`; quality-damaged but surviving stands leave no auditable hail mark. [[lat.md/state-seams#Field and records]]
- **F-06 — no damage observation.** `buildObservation` has no hail alert source (`observe.ts:936-969`); an agent sees the generic event alert (`:881-892`) and later a lower yield, but not a per-field damage readout before harvest.

## How to fix

1. Replace the binary kill condition at `agronomy.ts:1064-1071` with a per-field threshold on the same swath intensity used for quality (e.g. kill only when `swathIntensity01 >= killThreshold` and stage is young), so field position decides stand survival. Keep `deathCause:'hail'` and the `failed` stage for audit.
2. Route the quality term through `hailDamageFactor({ intensity: swathIntensity01, stage: field.cropStand.stage })` (`yield.ts:313-332`) in `agronomy.ts:1002-1017` instead of the flat `0.5 *` coefficient; delete the helper only if a single documented curve replaces it. Update [[lat.md/crops#Yield and harvest]] to match whichever path is live.
3. Persist `hailSwathIntensity01` / `hailDamagePct` and the triggering event id on the field/stand seam with neutral defaults, and validate them in `assertStateInvariants` ([[lat.md/invariants]]).
4. Add a seeded integration test (not just helper unit tests) asserting that under one hail day a high-exposure field has lower `cumulativeQuality` and a low-exposure field survives, and that a `hailDamageFactor` stage difference reaches harvest bushels.

## Evidence

Source-verified caller traces; `agronomy.ts:1002-1017,1027-1071,1109-1152`; `yield.ts:313-332`; `crop-completion.ts:786-788`; `phenology.ts:37-38`; `crop-zones.ts:487`; `observe.ts:881-892,936-969`; `tests/unit/engine/agronomy-environment-depth.test.ts:83,168-169,316-317,628`; [[lat.md/crops#Yield and harvest]], [[lat.md/state-seams#Field and records]], [[lat.md/invariants]]. Runtime seeded damage probe unavailable (environment EIO), see folder README.
