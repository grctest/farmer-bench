# Findings and fixes

Severity-ranked. Counts: Critical 0, High 0, Medium 2, Low 3.

---

## F36-01 [Medium] Bee-hazard yield factor is a flat boolean, not colony-scaled

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` (`:2036-2042`); caller `src/farmbench/engine/crop-completion-harvest.ts:1084-1099`.
- **Why:** The factor takes `{ sprayedAtBloom, coloniesForaging }` and returns a constant 0.88. It is not passed the number of foraging colonies, their population or their health, so a single weak hive and thirty strong hives carry the same yield penalty. The `coloniesForaging` flag is also a coarse `some(...)` over colonies.
- **Exact fix:** Change the input to `{ sprayedAtBloom, foragingColonies, effectiveHives, acres }` and scale the loss by pollinator demand, e.g. `1 - lossRate * min(1, effectiveHives / requiredHivesPerAcre(acres))`, using the existing `requiredHivesPerAcre` from `src/farmbench/engine/bees.ts`.
- **Positive regression scenario:** Spraying bloom with zero hives nearby yields factor 1.0; with full coverage it yields ≤0.88.
- **Negative regression scenario:** Not spraying at bloom yields exactly 1.0 regardless of hive count.

---

## F36-02 [Medium] Contract fallout hardcodes hives as adjacent

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/bees.ts:1622-1626`.
- **Why:** `beekeeperFallout({ hivesAdjacent: true, ... })` is passed unconditionally on the contract path. A bloom-spray breach on a field with no nearby colony still docks standing and fee, which overstates the penalty and contradicts the daily path, which uses `driftExposure > 0` (`:1152`).
- **Exact fix:** Pass `hivesAdjacent: (seamByColony.get(...)?.fieldId === targetFieldId) || driftExposure > 0`, or compute adjacency from colony-to-field distance.
- **Positive regression scenario:** A breach on a field with a nearby hive still docks standing.
- **Negative regression scenario:** A breach on a field with no hives docks nothing.

---

## F36-03 [Low] `notifyPollinators` does not validate the apiary id

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` (`:775-805`).
- **Why:** The field is checked (`:783-785`) but `apiaryId` is stored verbatim (`:790-796`), so a notice can name a nonexistent apiary and still suppress fallout.
- **Exact fix:** Reject when no apiary/site with that id exists (`UNKNOWN_APIARY`), and surface the enabling tool.
- **Positive regression scenario:** Notifying a real apiary records the notice.
- **Negative regression scenario:** A bogus apiary id is rejected and does not suppress fallout.

---

## F36-04 [Low] Pollinator notice protection is field-wide, not per-hive

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/sprayer-hygiene.ts#pollinatorNoticeActive` (`:867-883`).
- **Why:** Matching is on `fieldId` plus date window only. A notice for one apiary protects every colony exposed to that field, so an agent can coordinate once and shield unrelated hives.
- **Exact fix:** Match the notice's `apiaryId` against the colony's apiary seam when determining `coordinated` in `bees.ts:1112-1114` and `:1606-1608`.
- **Positive regression scenario:** A notice for apiary A suppresses damage for A's colonies.
- **Negative regression scenario:** Apiary B's colonies still take drift damage on the same field.

---

## F36-05 [Low] Daily fallout treats any in-season spray as a bloom spray

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/bees.ts:1153-1156`.
- **Why:** `bloomSpray` is `floweringFieldIds.has(targetFieldId) || inNectarSeason`, so a drift event during the nectar season but outside actual crop bloom still counts as a bloom spray for the standing hit.
- **Exact fix:** Use the field's live stage (`flowering`) only, or require the field's stand to be in an anthesis stage.
- **Positive regression scenario:** A spray on a flowering field docks standing as today.
- **Negative regression scenario:** A spray on a vegetative field during the nectar season does not count as a bloom spray.
