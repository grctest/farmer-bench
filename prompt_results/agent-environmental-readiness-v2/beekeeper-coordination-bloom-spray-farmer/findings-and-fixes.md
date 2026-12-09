# Findings and fixes

Severity-ranked. Counts: Critical 0, High 0, Medium 3, Low 3.

---

## F36-01 [Medium] Bee-hazard yield factor is a flat boolean, not colony-scaled

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` (`:2036-2042`); caller `src/farmbench/engine/crop-completion-harvest.ts:1084-1099`.
- **Why:** The factor takes `{ sprayedAtBloom, coloniesForaging }` and returns a constant 0.88. It is not passed the number of foraging colonies, their population or their health, so a single weak hive and thirty strong hives carry the same yield penalty. The `coloniesForaging` flag is also a coarse `some(...)` over colonies.
- **Exact fix:** Change the input to `{ sprayedAtBloom, foragingColonies, effectiveHives, acres }` and scale the loss by pollinator demand, e.g. `1 - lossRate * min(1, effectiveHives / requiredHivesPerAcre(acres))`, using the existing `requiredHivesPerAcre` from `src/farmbench/engine/bees.ts`.
- **Positive regression scenario:** Spraying bloom with zero hives nearby yields factor 1.0; with full coverage it yields ≤0.88.
- **Negative regression scenario:** Not spraying at bloom yields exactly 1.0 regardless of hive count.
- **Re-verified:** `crop-quality.ts:2036-2042` still takes two booleans and returns the constant 0.88; the caller passes `sprayedAtBloom` and a `some(...)` boolean (`crop-completion-harvest.ts:1090-1099`) (source-verified).
- **Fix assessment:** **Valid as written**. `requiredHivesPerAcre(cropId)` exists at `bees.ts:650` and is already used by contract sizing, so the fix reuses one authority. Guard the new formula against `acres <= 0` (return 1.0) and keep the current 0.88 as the floor when coverage is full.

---

## F36-02 [Medium] Contract fallout hardcodes hives as adjacent

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/bees.ts:1622-1626`.
- **Why:** `beekeeperFallout({ hivesAdjacent: true, ... })` is passed unconditionally on the contract path. A bloom-spray breach on a field with no nearby colony still docks standing and fee, which overstates the penalty and contradicts the daily path, which uses `driftExposure > 0` (`:1152`).
- **Exact fix:** Pass `hivesAdjacent: (seamByColony.get(...)?.fieldId === targetFieldId) || driftExposure > 0`, or compute adjacency from colony-to-field distance.
- **Positive regression scenario:** A breach on a field with a nearby hive still docks standing.
- **Negative regression scenario:** A breach on a field with no hives docks nothing.
- **Re-verified:** `bees.ts:1622-1626` still passes `hivesAdjacent: true` on the contract path, while the daily path uses `driftExposure > 0` (`:1152`) (source-verified).
- **Fix assessment:** **Valid as written**. Prefer the seam check (`seamByColony.get(...)?.fieldId === targetFieldId`) plus `driftExposure > 0`; a distance-based check must use the same `beeDriftExposureFactor` geometry as the daily path so the two paths cannot disagree again.

---

## F36-03 [Low] `notifyPollinators` does not validate the apiary id

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` (`:775-805`).
- **Why:** The field is checked (`:783-785`) but `apiaryId` is stored verbatim (`:790-796`), so a notice can name a nonexistent apiary and still suppress fallout.
- **Exact fix:** Reject when no apiary/site with that id exists (`UNKNOWN_APIARY`), and surface the enabling tool.
- **Positive regression scenario:** Notifying a real apiary records the notice.
- **Negative regression scenario:** A bogus apiary id is rejected and does not suppress fallout.
- **Re-verified:** `sprayer-hygiene.ts:783-785` validates only the field; `:790-796` stores `apiaryId` verbatim (source-verified).
- **Fix assessment:** **Valid as written**. The same validation should run in the `manage_sprayer` handler so the error is a specific envelope (`UNKNOWN_APIARY`) with an enabling tool, not a silent successful notice.

---

## F36-04 [Low] Pollinator notice protection is field-wide, not per-hive

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#pollinatorNoticeActive` (`:867-883`).
- **Why:** Matching is on `fieldId` plus date window only. A notice for one apiary protects every colony exposed to that field, so an agent can coordinate once and shield unrelated hives.
- **Exact fix:** Match the notice's `apiaryId` against the colony's apiary seam when determining `coordinated` in `bees.ts:1112-1114` and `:1606-1608`.
- **Positive regression scenario:** A notice for apiary A suppresses damage for A's colonies.
- **Negative regression scenario:** Apiary B's colonies still take drift damage on the same field.
- **Re-verified:** `pollinatorNoticeActive` (`sprayer-hygiene.ts:867-883`) matches `fieldId` plus date window only; the notice record carries `apiaryId` (`:790-796`) but no consumer reads it (source-verified).
- **Fix assessment:** **Valid as written**, but check the colony-to-apiary mapping first: the colony seam (`state.apiarySeams`) may not carry an apiary id, in which case the notice should key on the colony/site id or the fix needs a new mapping rather than a comparison. Do not silently treat an unmatched notice as active.

---

## F36-05 [Low] Daily fallout treats any in-season spray as a bloom spray

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/bees.ts:1153-1156`.
- **Why:** `bloomSpray` is `floweringFieldIds.has(targetFieldId) || inNectarSeason`, so a drift event during the nectar season but outside actual crop bloom still counts as a bloom spray for the standing hit.
- **Exact fix:** Use the field's live stage (`flowering`) only, or require the field's stand to be in an anthesis stage.
- **Positive regression scenario:** A spray on a flowering field docks standing as today.
- **Negative regression scenario:** A spray on a vegetative field during the nectar season does not count as a bloom spray.
- **Re-verified:** `bees.ts:1153-1156` still ORs `floweringFieldIds.has(targetFieldId)` with `inNectarSeason` (source-verified).
- **Fix assessment:** **Valid as written**. Keep `inNectarSeason` for colonies with no field seam (wildflower nectar), and use the live stand stage only when a target field exists; otherwise the fix would stop docking genuine wildflower-season bloom sprays.

---

## New findings (enhancement pass)

## NEW-01 [Medium] Pollinator gate treats every owned hive as adjacent to every field

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/work-order-label-checks.ts:174-175`, `:485-486` (`coloniesForaging: input.state.apiary.length > 0 && stage === 'flowering'`); consumer `src/farmbench/engine/application-constraints.ts:448-456`.
- **Why:** The `POLLINATOR` refusal fires whenever the farm owns any colony at all, regardless of distance or direction from the field. Placement standoffs (`BEE_DRIFT_STANDOFF_M`, `bees.ts:187-191`) and the proximity/direction-aware drift roll (`bees.ts:1115-1127`) do not participate. Consequences: (a) one hive in a distant yard blocks bloom-restricted sprays on every flowering field, so relocating hives or placing them away from the field changes nothing about legality; (b) the blocker is not "beside hives" as the stage-2 question states; (c) the agent gets no way to distinguish a genuinely hazardous spray from a legal one. The stage-2 document already describes the input as "live apiary presence plus flowering", so this is a known coarseness that never entered the findings list.
- **Exact fix:** Compute `coloniesForaging` from colonies whose seam field matches the sprayed field (or whose drift exposure to the field is positive), reusing the same geometry as `beeDriftExposureFactor`; keep a conservative fallback only when the colony has no seam.
- **Positive regression:** A bloom-restricted spray on field A with all hives placed at field B is allowed, while the same spray with a hive on A is refused.
- **Negative regression:** A non-bloom-restricted label is still allowed, and a flowering field with a hive seam still refuses exactly as today.

## Enhancement pass summary

| Disposition | Findings |
|---|---|
| Confirmed | F36-01, F36-02, F36-03, F36-04, F36-05 |
| Corrected | none |
| Invalidated | none |
| New | NEW-01 (Medium) |

All six are source-verified; runtime was not re-probed. The verdict stays **Partially functional**:
the hazard and coordination levers are real, while the hazard factor, adjacency assumptions,
notice scoping and the pollinator gate remain coarse.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F36-01 | Medium | OPEN | `beeHazardYieldFactor` still takes two booleans and returns constant 0.88 (`engine/crop-quality.ts:2036-2042`); the caller passes booleans (`engine/crop-completion-harvest.ts:1090-1099`). |
| F36-02 | Medium | OPEN | Contract path still passes `hivesAdjacent: true` (`engine/bees.ts:1622-1626`) while the daily path uses `driftExposure > 0` (`:1152`). |
| F36-03 | Low | OPEN | `notifyPollinators` validates the field only and stores `apiaryId` verbatim (`engine/sprayer-hygiene.ts:783-796`). |
| F36-04 | Low | OPEN | `pollinatorNoticeActive` matches `fieldId` plus date window only; `apiaryId` is never read (`engine/sprayer-hygiene.ts:867-883`). |
| F36-05 | Low | OPEN | `bloomSpray` still ORs field flowering with `inNectarSeason` (`engine/bees.ts:1153-1156`). |
| NEW-01 | Medium | OPEN | `coloniesForaging` is still global apiary presence (`tools/work-order-label-checks.ts:175,486`), consumed by `pollinatorAllowed` (`engine/application-constraints.ts:448-456`). |
<!-- closure-pass:end -->
