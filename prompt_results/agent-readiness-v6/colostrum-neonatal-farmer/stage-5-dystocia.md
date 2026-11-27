# Stage 5 — Dystocia

## Stage verdict: Not functional

`get_herd_status` publishes a dam-side dystocia risk, but the Night calving path still rolls dystocia only when `sireBirthWeightKg` exists, which this persona never supplies.

## Scope

Trace `manage_livestock action=assist_birth`, calving/parturition aliases, method costs, operator skill, seeded losses and dam/calf outcomes.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_livestock action=assist_birth` livestock `*`; `assistBirthLivestock` (registry-livestock-husbandry.ts:648) | source-verified |
| Provider schema/fallback/aliases | `herdId`/`herd_id`, `method`, `operatorId` admitted | source-verified |
| Dispatcher validation | herd prerequisite, skill derivation via `routineOperatorSkill`-style state lookup | source-verified |
| Handler | assisted birth posts a ledger fee derived from fresh cash and seeds a colostrum reserve via `recordHerdBirth` (registry-livestock-husbandry.ts:755-776) | source-verified |
| Engine | `dystociaAtCalving` (livestock-husbandry.ts:433) uses `dystociaRisk` (livestock-ration.ts:477); `damSideDystociaRisk` (care.ts:473) used only by `get_herd_status` (foundation.ts:239) | source-verified |
| Night caller | `advanceHerdForTick` gates on `herd.breedingInputs?.sireBirthWeightKg !== undefined` before calling `dystociaAtCalving` (livestock-tick.ts:577-580) | source-verified |
| Persisted state/invariants | `herd.breedingInputs`, birth/death movements under `assertLivestock` | source-verified |
| Observation | `DYSTOCIA` notice and dam-side risk readout; no `requires:'assist_birth'` enabling tool on the risk alert | source-verified |
| Ledger/NAV/scoring | vet/dystocia fee posts ledger; calf loss appends a death movement and zero colostrum reserve | source-verified |

## Positive path

With a sire birth weight on record, a Night calving rolls dystocia, emits a notice and may lose the calf; `assist_birth` is a reachable recovery with a fee.

## Negative/guard path

For a bought-bred or unweighted-sire herd, the Night gate is false so no dystocia outcome is produced even when the status tool reports high dam-side risk.

## Findings

- **CN-A (High):** compute a dam-side baseline in `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` by calling `src/farmbench/engine/care.ts#damSideDystociaRisk` when `sireBirthWeightKg` is absent, and keep sire weight as an aggravator; add a `calving-risk` alert naming `assist_birth` in `src/farmbench/engine/observe-alerts.ts`.

Source label: source-verified throughout. No runtime probe was run.
