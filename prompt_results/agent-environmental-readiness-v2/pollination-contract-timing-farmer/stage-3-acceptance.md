# Stage 3 — Acceptance (pollination-contract-timing farmer)

**Purpose.** Is the contract live and are assigned colonies tracked correctly?

## What works

`accept_contract` (`registry-apiary-contracts.ts:316-475`) validates the offer, rejects elapsed/observation-only windows (`:369-383`), checks `hiveCount` capacity (`:384-397`), selects unreserved living colonies (`:398-421`) and writes a `FieldedContract` with `startDay/endDay/colonyIds/acres/requiredHives/fieldId/cropId` (`:422-443`). `activePollinationContractColonyIds` (`bees.ts:640-656`) tracks reserved colonies by accepted contract and day; `ApiaryPollinationContract` carries settlement fields (`bees.ts:287-318`). Rentals are excluded from honey harvest (`registry-apiary-harvest.ts:75-82`). `source-verified`.

## What is broken / missing

**OPEN F38-02 (MEDIUM) — acceptance relocates hives for free.** On signing, the handler writes `apiarySeams.fieldId` for every rented colony (`:446-458`), bypassing `hiveMoveStress` (`bees.ts#hiveMoveStress`), `repositionCost` (`apiary-quality.ts:595-612`) and the `requireStandPlan` briefing gate used by `manageBeesPlace` (`registry-apiary-upkeep.ts:119,157`; `registry-livestock-bees-actions.ts:58-194`). A contract can therefore reassign hives to a field at zero cost/stress/briefing, which a deliberate place/reposition action would charge. `source-verified`.

## How to fix

Route contract hive assignment through the place/briefing gate, or charge `repositionCost` + `hiveMoveStress` and require a stand plan before writing the seam. If free assignment is intentional for rent-out contracts, document it and publish the basis in the contract payload.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Contract tracked; hive assignment bypasses move cost/briefing. Governing symbols re-verified in `src/`: `stageForStandGdd`, `normalizeCalibratedSpeciesId`, `driftExposureForPlacement`. Leading caveat: [Medium] contract acceptance relocates hives for free and offer IDs embed mutable GDD-derived days.
