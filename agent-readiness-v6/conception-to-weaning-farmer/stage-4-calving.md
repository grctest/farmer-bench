# Stage 4 — Calving — conception-to-weaning

## Stage verdict

Partially functional.

## Scope

Trace sire/dam dystocia risk, `assist_birth` methods `jack|vet|section`, final-week assist window, fees, calf loss, dam health, birth records and recovery; verify alerts arrive before the window closes.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `assist_birth` in `manageLivestockHusbandry` `registry-livestock-husbandry.ts`; `get_herd_status` | Exposed | source-verified |
| Provider schema / fallback / aliases | `method`, `calfId`, `head` aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`, herd/species gate | Enforced | source-verified |
| Handler | `dystociaAtCalving` `livestock-husbandry.ts:433`; `assistBirthLivestock` | Real handler | source-verified |
| Engine mutation | calf loss/dam penalty/fees; colostrum reserve banked at birth | Mutates | source-verified |
| Scheduler / Night caller | `livestock-tick.ts:579` Night calving roll | Runs | source-verified |
| Persisted state / invariants | birth records, `assertLivestock` | Guarded | source-verified |
| Observation | `damSideDystociaRisk` alert `foundation.ts:239` with `sireWeightKnown` | Observable | source-verified |
| Ledger / NAV / scoring | vet fee posted from fresh ledger | Settled | source-verified |

## Positive path

`dystociaAtCalving` (`livestock-husbandry.ts:433`) uses `dystociaRisk` with sire/dam weights to decide calf loss, dam penalty and a notice; births bank a colostrum reserve (`COLOSTRUM_LITRES_PER_CALF`), and `damSideDystociaRisk` publishes a dam-side risk with reasons before the window.

## Negative / guard path

`dystociaAtCalving` returns a calm outcome whenever `herd.breedingInputs?.sireBirthWeightKg` is undefined (`livestock-husbandry.ts:447-448`), so a calving with unknown sire weight cannot express dystocia despite the dam-side alert. No runtime probe verified the final-week assist window or fee settlement.

## Exact citations

- `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving` (`:433`)
- `src/farmbench/engine/livestock-ration.ts#dystociaRisk` (`:477`)
- `src/farmbench/engine/care.ts#damSideDystociaRisk` (`:473`)
- `src/farmbench/tools/registry/foundation.ts` (`:239`)
- `src/farmbench/engine/livestock-tick.ts` (`:579`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| CW-03 | High | Dystocia defaults to calm without a caller-supplied sire birth weight. |
