# Stage 5 — Efficacy and stage-weighted damage

**Question:** trace control decay and stage-weighted damage through crop quality and harvest; verify a control suppresses only existing loss and never creates damage.

**Stage verdict:** **Fully functional at the mechanic level.** `wildlifeFieldFactor` is a live trailing factor in the agronomy tick; decay and expiry are real; the factor is bounded to `[0,1]` and a control can only raise it toward 1. The loss it suppresses is self-activated by scouting (M-62-1). No runtime probe was run.

## Evidence matrix

| Claim | Evidence class | Source symbol |
|---|---|---|
| `wildlifeFieldFactor` is called as a trailing factor in the per-tick agronomy pass | source-verified | `src/farmbench/engine/agronomy.ts:1742` (inside `createAgronomySystem`) |
| Returns exactly 1 when the seam is absent or nothing is planted | source-verified | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` (510–512) |
| Damage follows hidden seeded `wildlifePressure`, gated by per-species economic threshold and vulnerability window | source-verified | `src/farmbench/engine/wildlife.ts:515–527`, `#wildlifeVulnerableOnDay` (486–498), `#economicThresholdForSpecies` (320–337) |
| Damage capped at `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`; factor rounded and bounded ≤1 | source-verified | `src/farmbench/engine/wildlife.ts:528–529`, `#MAX_WILDLIFE_DAMAGE_SHARE` (152) |
| A control only reduces `remaining = 1 - efficacy` (best single control, no stacking) | source-verified | `src/farmbench/engine/wildlife.ts#wildlifeDamageRemainingForSpecies` (410–429) |
| Efficacy decays by `habituationPerDay`, expires after `persistenceDays` | source-verified | `src/farmbench/engine/wildlife.ts#controlEfficacy` (272–291), `#WILDLIFE_CONTROLS` (94–131) |
| Daily pest quality (including the wildlife factor) is averaged into stand quality, not compounded | source-verified | `src/farmbench/engine/phenology.ts#addQualitySample` (930–977), `#meanDailyQuality` (981–998) |
| Stand quality feeds biological yield and harvest settlement | source-verified | `src/farmbench/engine/agronomy.ts:2033`; `lat.md/crops.md#Yield and harvest` (source-derived design) |
| Sunflower bird-exposure loss uses the same netting factor at harvest and in observation | source-verified | `src/farmbench/engine/crop-completion-harvest.ts:1239–1254`; `src/farmbench/engine/observe-alerts.ts:3940–3957`; `src/farmbench/engine/wildlife.ts#birdDamagePctForExposure` (448–461) |
| Strict-mode `requireControl` skips damage when no effective control exists (policy inversion, unreachable from public tools) | source-verified | `src/farmbench/engine/wildlife.ts:513–525`; `recordWildlifeObservation` strict flag only at `wildlife.ts:819` |

## Complete trace

**Public tool / action and exact schema.** Efficacy has no standalone tool; it is consumed by `get_wildlife_status` (which reports `controls[].efficacy`) and observed indirectly through crop yield/grade. The originating mutations are `scout_wildlife` and `install_wildlife_control` (stages 2/4).

**Registration and availability predicate.** The agronomy system that consumes the factor is assembled by `createStandardSystems` in `src/farmbench/engine/systems.ts` and ordered by `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts`). Every tick's `fieldPestQuality` call includes the wildlife factor, so no additional tool gate is involved.

**Handler.** Not a handler path; `createAgronomySystem` computes `pestQ = fieldPestQuality(...) * wildlifeFieldFactor(...) * ...` (agronomy.ts:1691–1755) and stores it as `pestQuality` (2033). `phenology.addQualitySample` accumulates it per tick and `meanDailyQuality` averages it; `biologicalYield` converts accumulated quality into harvest bushels.

**Engine mutation.** The wildlife factor itself is pure; the mutation is the stand's accumulated quality product, which persists on `field.cropStand.qualityAccumulator`/`qualityHistory`. The sunflower bird-damage path additionally persists `birdDamagePct` on the harvested lot (`crop-completion-harvest.ts:1243–1254`).

**Scheduler / Night caller.** `runTick` (`src/farmbench/engine/tick.ts#runTick`) drives `createAgronomySystem` each phase; the Night harvest completion calls the bird-damage helper. No work order is created for decay — it is a function of the absolute run-day clock.

**Persisted state and invariants.** `field.wildlife.controls` (cap/validity at `invariants-extra.ts:566–583`) and `field.cropStand` quality fields (crop-stand quality-ledger checks in `invariants.ts`). No new state is minted by the factor.

**Observation / alert.** `get_wildlife_status` reports each control's current efficacy and decision fields; `get_observation` publishes `wildlifeObservation` plus the sunflower `birdDamagePct` projection using the identical helper (`observe-alerts.ts:3940–3957`), labelled advisory and `settlementInput: false`.

**Ledger / NAV settlement.** No direct posting from decay. Yield changes flow into harvested-lot book value and cash at sale; neighbour standing from complaints writes down NAV (stage 6). Growing-crop NAV uses `growingCropValueCents` under the scoring haircut (`src/farmbench/engine/scoring.ts`), so a damaged stand's mark is lower.

**Exact source symbol summary.** `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor`, `#controlEfficacy`, `#wildlifeDamageRemainingForSpecies`, `#birdDamagePctForExposure`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `#fieldPestQuality`; `src/farmbench/engine/phenology.ts#dailyQualityProduct`, `#addQualitySample`, `#meanDailyQuality`.

## Gate assessment

- **Exposed / Reachable / Executed:** pass for the mechanic (the factor is wired into the live tick).
- **Effective:** pass — the factor changes crop quality and yield; a control reduces only existing damage (`remaining` shrinks, factor rises toward 1; capped at 1). A control never creates damage: every term added to `damage` is non-negative and subtracted from 1.
- **Observable and recoverable:** partial — the damage factor's *effect* is visible but the hidden pressure driving it is not (M-62-1).
- **Settled and durable:** pass — persisted stand quality and control records survive ticks and year boundaries under invariants.
- **Repeatable and economical:** repeatable after expiry; economics not established (stage 7).
