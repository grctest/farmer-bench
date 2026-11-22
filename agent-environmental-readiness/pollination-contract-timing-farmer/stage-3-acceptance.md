# Stage 3 — Acceptance

Acceptance is genuinely wired: `accept_contract` validates the recomputed offer, selects live unreserved colonies, and appends a fully tracked `ApiaryPollinationContract` to `state.apiaryContracts`. Colony reservation is real and has an opportunity cost. But `requiredHivesPerAcre` — the section-4 symbol that should tie hive count to the target field — is used only for crop-yield coverage, never to size or validate a contract.

## What works

- `manage_bees action=accept_contract` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:121-190`) requires `offerId` and a positive-integer `hiveCount` (`:122-138`), rejects counts above `offer.maxHives` (`:139-145`), recomputes `nextPollinationOffer` at call time (`:124`), and verifies the id matches (`:125`).
- `colonyIds` are selected from living, healthy, unreserved hives (`:146-163`) and the constructed contract (`:171-181`) is appended to `apiaryContracts` (`:183-189`) — a real state mutation, not a notice.
- `ApiaryPollinationContract` (`src/farmbench/engine/bees.ts:123-137`) carries `id`, `yearIndex`, `startDay`, `endDay`, `feeCentsPerHive`, `colonyIds`, `acceptedYearIndex`, `acceptedDay`, `status` (`accepted` → `settled`), and settlement result fields — the contract is fully tracked through its lifecycle.
- `activePollinationContractColonyIds` (`bees.ts:464-480`) filters accepted contracts by `yearIndex` and `[startDay, endDay]` and flattens `colonyIds` into a set. It is used by `createApiarySystem` to suppress nectar flow for rented colonies (`bees.ts:620-624,744-753`) and by honey harvest to exclude them from extraction (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:37-44,160-183,304-311`). Rental is therefore a real, costly commitment. [[lat.md/livestock#Apiary]]
- `isColonyReservedForPollination` (`bees.ts:483-493`) gates hive moves: a colony committed to a paid contract needs a stand plan (`requireStandPlan`, `src/farmbench/tools/livestock/registry-apiary-upkeep.ts:118-149`), with an explicit `enablingTool: 'manage_bees'` and `argument: 'standPlanId'` in the rejection (`:138-147`). [[lat.md/tool-domains#Work-order tools]]
- `requiredHivesPerAcre` (`bees.ts:381-383`) and `pollinationSensitivity` (`:386-388`) are real lookup tables from crop id to hive density/yield response; `pollinationFactor` (`:403-428`) uses them to compute a bounded yield multiplier.

## What is broken or missing for an AI agent

- **`requiredHivesPerAcre` never touches the contract.** `accept_contract` validates only `hiveCount <= maxHives` (`:139-145`); it neither reads the target field's acres nor calls `requiredHivesPerAcre`. Settlement (`bees.ts:991-998`) pays `feeCentsPerHive × fulfilledColonies` with no coverage check. An agent can rent 1 hive for a 100-acre orchard or 30 for a 1-acre plot and be paid identically per hive. The symbol is relevant to crop yield via `agronomy.ts:733-742`, not to the rental.
- **No `fieldId`/`cropId` on the offer or contract.** `PollinationOffer` (`registry-apiary-contracts.ts:14-21`) and `ApiaryPollinationContract` (`bees.ts:123-137`) have no target field. "Delivery" later depends entirely on a separate hive-move seam (`apiarySeams.fieldId`), so acceptance and target assignment are decoupled: the agent accepts a generic window, then must separately discover `plan_move`/`place` with `standPlanId`.
- **Offer freshness race.** `accept_contract` recomputes the offer (`:124`) and requires an exact id match (`:125`). If the agent calls `offers` on day 59 (year 0) and `accept_contract` on day 60, the recomputed offer targets year 1 with a different `POLL-1-60-240` id and the call is rejected "pollination offer is unavailable" (`:129`). No stale-offer hint is returned.
- **Reachability friction in delivery briefing.** `manageBeesPlace` refuses a second placement for a colony once `placementConfigured === true` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:55-61`); re-briefing requires `reposition` (`:994-1110`). `manage_bees action=forage` does **not** create a seam — `manageBeesForage` returns state unchanged with only a computed index (`:1287-1334`). An agent that assumes "forage" assigns a colony to a field gets full settlement failure at the end of the window.

## How to fix

- Add `fieldId`/`cropId` and `requiredHives = acres × requiredHivesPerAcre(cropId)` to `PollinationOffer` and `ApiaryPollinationContract`; validate `hiveCount` against that requirement (with a documented override) in `accept_contract`, and echo it in the offer.
- Bind the accepted contract's `fieldId` into the hive-move briefing so `accept_contract` can return the exact `plan_move` arguments (`colonyId`, `forageTarget`, `contractId`, `standPlanId`) in its success data, removing the discovery gap.
- Return a structured `STALE_OFFER` result carrying the current `offerId` when the recomputed offer differs, instead of a generic availability rejection.
- Make `manage_bees forage` either write the seam or be documented/read-only; point `enablingTool` at the real briefing path.

## Evidence

Source-verified: `registry-apiary-contracts.ts:14-21,121-190`; `bees.ts:123-137,381-428,464-493`; `registry-apiary-harvest.ts:37-44,160-183,304-311`; `registry-apiary-upkeep.ts:118-149,156-246`; `registry-livestock-bees-actions.ts:41-205,994-1110,1287-1334`; `agronomy.ts:733-742`.
