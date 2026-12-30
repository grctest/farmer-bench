# 03 — Acceptance

Stage goal: `accept_contract` creates a live `ApiaryPollinationContract` that is tracked by
`activePollinationContractColonyIds` and carries `requiredHivesPerAcre` / `requiredHives`.

## What happens on acceptance (source-verified)

`manageApiaryContracts` action `accept_contract` (`registry-apiary-contracts.ts:412+`):

1. Recomputes the current offers and finds the matching `offerId`. If the ID changed and a
   key-equivalent offer exists, it returns `STALE_OFFER` with `freshOfferId`.
2. Refuses if `offer.observationOnly === true` or the window has started
   (`startDay <= current day`) → `POLLINATION_WINDOW_ELAPSED`.
3. Requires a positive integer `hiveCount ≤ offer.maxHives`, else `OVER_CAPACITY`.
4. Resolves a field binding: `offer.fieldId ?? input.fieldId`. A field-less offer must be given
   a `fieldId`, else validation explains the missing binding. An unknown field returns
   `UNKNOWN_FIELD`; a `failed` stand returns `PRECONDITION_FAILED`.
5. Selects unreserved live/healthy colonies (filtered by `population > 0` and `healthPct > 0`),
   returning `NO_LIVING_COLONIES` on shortfall.
6. Rejects duplicate contracts for the same offer/kept ledger once-key (`DUPLICATE_YEAR`).
7. Computes the booking deposit and, when the bound field is a farm field, marks the contract
   `direction: 'internal'` and skips the deposit.
8. Writes each colony's `apiarySeams[].fieldId` to the bound field **for free**.
9. Persists the contract in `state.apiaryContracts` with `id`, `yearIndex`, `startDay`,
   `endDay`, `feeCentsPerHive`, `colonyIds`, `acceptedDay`, `status: 'accepted'`,
   `settlementRisk`, `acres`, `requiredHives`, `coverageShortfall`, `fieldId`, `cropId`, and
   `counterpartyId`/`counterpartyName`.

## Tracking

- `ApiaryPollinationContract` (`bees.ts:366`) is the persisted shape.
- `activePollinationContractColonyIds(contracts, yearIndex, day)` (`bees.ts:826`) returns the
  colony IDs for contracts that are `accepted`, in the contract year, and within
  `[startDay, endDay]`. It feeds crop pollination coverage in
  `agronomy.ts` (`rentedHivesForField` / `effectiveHives`), honey suppression for rented
  colonies, and the offer `maxHives` reservation.
- `requiredHivesPerAcre` (`bees.ts:669`) derives from `CROP_POLLINATION`; `requiredHives` is
  stored on the accepted contract and `coverageShortfall = max(0, requiredHives - hiveCount)`.
- `inspect_contracts` returns `state.apiaryContracts`; `get_apiary_quality` exposes the same
  fields per colony.

## What works

- Acceptance is genuinely state-mutating: the contract, colony reservation, and seam binding
  are all persisted and visible through `inspect_contracts` / `get_apiary_quality`.
- Window gating and stale-offer recovery are present.
- Probe: `accept_contract` on day 72 accepted `POLL-0-F-001-91-109` and the contract settled later
  under that ID.
- The invariant `assertApiaryContracts` (`state/invariants-livestock.ts`) enforces
  `colonyIds` live while accepted and re-derives settlement cents for settled contracts.

## What is broken or missing

- **Free relocation (Medium).** The acceptance path rewrites `apiarySeams` to the bound field
  (lines ~628–650) with no `hiveMoveStress`, no `plan_move`/`standPlanId`, and no move cost,
  even though the apiary docs state that paid pollination needs a briefed move and moves incur
  stress. An agent can teleport hives onto a field at zero cost/health by accepting a contract.
- **`rent-out` is unreachable (Medium).** Because `bindingFieldId` must be one of the farm's
  fields, `pollinationContractIsInternal` always returns `true` and `direction` is `'internal'`.
  The documented `rent-out` cash flow (the paid contract for a foreign/absent field) is never
  reachable via `accept_contract`. All settlements therefore move no cash.
- **Coverage shortfall is silent after acceptance.** `coverageShortfall` is recorded, but
  nothing surfaces an alert when `hiveCount < requiredHives`; the factor impact only shows up
  at settlement.

## Fixes

- In `manageApiaryContracts` accept path, when a colony's seam field changes, require a hive
  move (or apply `hiveMoveStress` and a move cost) instead of assigning the seam silently.
- Expose an explicit rent-out acceptance path (offer with no field binding / external
  counterparty) so the paid path is reachable, or amend `lat.md/livestock.md` to say the cash
  leg is engine-only.
- Emit an alert/notice when `coverageShortfall > 0` at acceptance.

## Evidence

- `source-verified`: `registry-apiary-contracts.ts` accept block (lines ~412–700),
  `bees.ts#activePollinationContractColonyIds`, `bees.ts#ApiaryPollinationContract`.
- `runtime-probed`: acceptance succeeded and settled; seam rewrite confirmed with no stress.
