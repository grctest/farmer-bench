# Findings and fixes (enhanced) - beekeeper-coordination-bloom-spray farmer

Canonical cleaned list. Evidence class for every entry: **source-verified**. Runtime not re-probed.

## F36-01 [Medium] - Bee-hazard yield factor is a flat boolean, not colony-scaled

- **File/symbol:** `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` (`:2036-2042`); caller `src/farmbench/engine/crop-completion-harvest.ts:1079-1099`.
- **Why it matters:** the factor takes `{ sprayedAtBloom, coloniesForaging }` and returns a constant 0.88. One weak hive and thirty strong hives carry the same 12% yield penalty, and `coloniesForaging` is a coarse `some(...)` over colonies that ignores health/population.
- **Improved fix:** pass `{ sprayedAtBloom, foragingColonies, effectiveHives, cropId, acres }` and scale the loss by pollinator coverage: `1 - lossRate * min(1, effectiveHives / (requiredHivesPerAcre(cropId) * acres))`. Note `requiredHivesPerAcre` is keyed by **cropId** (`bees.ts:650`), not acres; `effectiveHives` is at `bees.ts:783`.
- **Positive regression:** spraying bloom with zero hives nearby yields 1.0; with full coverage it yields <= 0.88.
- **Negative regression:** not spraying at bloom yields exactly 1.0 regardless of hive count.

## F36-02 [Medium] - Contract fallout hardcodes hives as adjacent

- **File/symbol:** `src/farmbench/engine/bees.ts:1622-1626` (`hivesAdjacent: true` at `:1623`).
- **Why it matters:** a bloom-spray breach on a contract field docks standing and fee even with no hive near that field, overstating the penalty and contradicting the daily path, which uses `driftExposure > 0` (`:1152`).
- **Improved fix:** compute adjacency from the exposed colonies' seam fields or nearest hive-to-field distance (the value already available to the drift geometry), not a literal. Keep the contract field as the spray target and the hive field as the adjacency target; do not equate them.
- **Positive regression:** a breach on a field with a nearby hive still docks 12 standing and 25% of the fee.
- **Negative regression:** a breach on a field with no hives within drift distance docks nothing.

## F36-03 [Low] - `notifyPollinators` does not validate the apiary id

- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` (`:775-805`; field validated `:783-785`, `apiaryId` stored verbatim `:790-796`).
- **Why it matters:** a notice can name a nonexistent apiary and still suppress fallout; moreover `apiaryId` is never read anywhere (`grep apiaryId` -> only the record definition `:79`, the parameter `:778` and the store `:793`), so the field is decorative.
- **Improved fix:** first define the identity. `ApiarySeamState` has `colonyId`, `siteKind`, `standId` but no apiary id (`engine/state/foundation-seams.ts:454-464`). Either validate `apiaryId` against live colony ids / seam stand ids and consume it in `pollinatorNoticeActive`, or remove the argument from the tool contract. Reject unknown ids with an enabling tool.
- **Positive regression:** notifying a real apiary/site records the notice and it protects that apiary's colonies.
- **Negative regression:** a bogus id is rejected and does not suppress fallout.

## F36-04 [Medium, re-graded from Low] - Pollinator notice protection is field-wide, not per-hive

- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#pollinatorNoticeActive` (`:867-883`); consumers `src/farmbench/engine/bees.ts:1112-1114`, `:1606-1608`; `src/farmbench/engine/crop-operations.ts:1011-1021`.
- **Why it matters:** matching is on `fieldId` plus a 30-day date window only (`POLLINATOR_NOTICE_VALID_DAYS`, `sprayer-hygiene.ts:47`). A notice filed for one apiary protects every colony exposed to that field, so an agent coordinates once and shields unrelated hives. The prompt's own remaining caveat grades this Medium.
- **Improved fix:** after settling the `apiaryId` identity (F36-03), match the notice's apiary/colony identity against the exposed colony in `bees.ts` when deciding `coordinated`; keep the date window.
- **Positive regression:** a notice for apiary A suppresses damage and fallout for A's colonies.
- **Negative regression:** apiary B's colonies on the same field still take the drift draw and fallout.

## F36-05 [Low] - Daily fallout treats any in-season spray as a bloom spray

- **File/symbol:** `src/farmbench/engine/bees.ts:1153-1156`.
- **Why it matters:** `bloomSpray` is `floweringFieldIds.has(targetFieldId) || inNectarSeason`, so a drift event during the nectar season but outside actual crop bloom still counts as a bloom spray for the standing hit.
- **Improved fix:** use the field's live anthesis stage only; if wild/unseamed colonies need in-season conservatism, scope `inNectarSeason` to colonies without a seam.
- **Positive regression:** a spray on a flowering field docks standing as today.
- **Negative regression:** a spray on a vegetative field during the nectar season does not count as a bloom spray.

## NEW-BK-01 [Medium] - Coordination notice is matched to the hive's field, not the sprayed field

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/bees.ts:1110-1114`: `sprayFieldId = sprayOrder?.fieldId`, `targetFieldId = seam?.fieldId ?? sprayFieldId`, `coordinated = pollinatorNoticeActive(state, targetFieldId, ...)`; drift is computed from `sprayFieldId` at `:1115-1127`.
- **Why it matters:** when a colony is seamed to field A but a neighbouring field B is being sprayed, a notice filed for B (the field actually sprayed) does not set `coordinated`, so the colony takes drift damage and fallout; a notice for A suppresses a spray on B. The agent's correct coordination action can fail while an irrelevant one succeeds.
- **Improved fix:** `coordinated` must test the sprayed field (`sprayFieldId`); the hive field remains the adjacency/fallout input. Do this together with F36-02.
- **Positive regression:** notifying the sprayed field suppresses the drift draw for all exposed colonies.
- **Negative regression:** notifying an unrelated field does not suppress drift on the sprayed field.

## NEW-BK-02 [Low] - Contract fallout uses settlement-time flowering instead of spray-time stage

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/bees.ts:1609-1626`: `contractBloomSpray` evidence (`apiary-gates.ts:144-175`) is intersected with `floweringFieldIds.has(targetFieldId)` at `:1613-1618`. Spray-time stage is available in work-order/completed-spray data (e.g. `growthStageAtApplication`, `crop-completion-harvest.ts:1079-1083`).
- **Why it matters:** a spray applied during bloom but settled after petals drop produces `bloomSpray = false` and no fallout; conversely a non-bloom spray early in the contract can be treated as a bloom breach if the field is flowering at settlement.
- **Improved fix:** have `contractBloomSpray` (or the fallout call) derive the stage at application from the work-order effect data and use that for `bloomSpray`.
- **Positive regression:** a spray applied at flowering docks standing even if the contract settles later.
- **Negative regression:** a spray applied pre-bloom does not dock even if the field flowers by settlement.
