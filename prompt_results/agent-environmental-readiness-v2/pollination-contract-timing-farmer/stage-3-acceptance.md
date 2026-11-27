# Stage 3 — Acceptance

**Prompt requirement:** is the contract live and tracked, with `ApiaryPollinationContract`, `activePollinationContractColonyIds`, `requiredHivesPerAcre`?

## What works

- `manage_bees accept_contract` validates the offer id, `hiveCount` (positive integer, ≤ `maxHives`), and available unreserved colonies; it then appends an `ApiaryPollinationContract` with `id`, `yearIndex`, `startDay`, `endDay`, `feeCentsPerHive`, `colonyIds`, `acceptedYearIndex/Day`, `status:'accepted'` and optional `fieldId`/`cropId` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:221-317`; interface at `src/farmbench/engine/bees.ts:243-265`). Real state mutation; no notice-only result.
- `activePollinationContractColonyIds` filters accepted contracts by year and day window and returns the union of `colonyIds` (`bees.ts:538-555`); `isColonyReservedForPollination` blocks splitting a committed colony (`bees.ts:557-568`, `registry-livestock-bees-actions.ts:819-828`).
- Acceptance brands every rented colony's `apiarySeam.fieldId` to the offer's field (`registry-apiary-contracts.ts:290-304`) — a prerequisite for the delivery settlement, since delivery is resolved by seam→field→stand.
- `requiredHivesPerAcre` and `pollinationSensitivity` are real per-crop tables (`bees.ts:436-463`) and drive `pollinationFactor` (`:477-503`) for crop yield; `effectiveHives` weights live/healthy colonies (`:570-585`).
- `inspect_contracts` publishes the full contract array for verification (`registry-apiary-contracts.ts:185-190`), and `get_field_status`/observation expose bloom context.

## What is broken / missing for an AI agent

- The fallback offer has no `fieldId`; `accept_contract` only brands seams when `offer.fieldId !== undefined` (`registry-apiary-contracts.ts:293-304`), so an accepted fallback contract can **never** deliver — it will settle at booking fee regardless of bee health. The tool result does not warn of this.
- Acceptance does not verify that the named colonies' `placement`/health are adequate for delivery beyond `population > 0 && healthPct > 0` (`:261-269`); a sick but alive colony counts as a rented hive and can depress the fee factor at settlement.
- `hiveCount` is limited to currently unreserved colonies but the contract stores only ids; if a colony dies before the window there is no replacement path.

## How to fix

1. Mark fallback offers `settlementRisk: 'booking-only'` and require an explicit `acknowledgedBookingOnly: true` argument before accepting them.
2. Validate placed/healthy colonies at acceptance and expose `projectedFeeFactor` in the result.
3. Add a replacement-hive action or allow reassigning a dead colony's slot before `endDay`.
