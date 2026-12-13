# Stage 02 - Intake capacity, assignment and safety (stages 4, 5, 7)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 4 - Scheduling, capacity and intake limits

**Verdict: fully functional (with a history-growth caveat).**

- Published cap: `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` = 1,000
  (`engine/state/community-state.ts:57-65`); accepted phases are
  morning/afternoon/evening (`:67-71`). `donate` rejects an out-of-window call
  as `INTAKE_CAPACITY_EXCEEDED` with `enablingTool: end_phase`
  (`registry/community.ts:293-300`) and an over-cap gift with
  `INTAKE_CAPACITY_EXCEEDED` + `enablingTool: end_day`
  (`:1437-1450,1533-1545`).
- Quantity is a positive safe integer for product gifts
  (`registry/community.ts:1402-1411`); inventory is decreased by exactly the
  donated quantity and `valueCents` is reduced proportionally
  (`:1469-1488`).
- Replay: `deriveDonationTransferId` is `donation-<year>-<day>-<neighbour>-<sourceId>`
  (`engine/community.ts:266-279`); `donationPreconditions` refuses a duplicate
  transfer id before any mutation (`registry/community.ts:301-311`).
- Night: `communityComplaintsNight` resets only the daily window each Night,
  preserving receipts and standing points
  (`engine/finance/lifecycle-night.ts:22-36`; `engine/community.ts:341-356`).
- Invariant: `assertFoodBankIntake` pins `dailyCapUnits` to the published cap,
  bounds `remainingUnits`, and rejects duplicate transfer ids
  (`engine/state/invariants-community.ts:71-120`).
- Caveat: the receipt history is never pruned and the invariant rejects more
  than 10,000 records (`invariants-community.ts:87-88`), so a long enough run
  eventually trips a harness invariant - FB-M3.

## Stage 5 - Task assignment, review and delegation

**Verdict: partially functional.**

- `donate` validates the neighbour id (`UNKNOWN_NEIGHBOUR`), lot and quantity
  before mutating (`registry/community.ts:1394-1411`), requires an explicit
  `actingAs` equal to `ORG_OWNER_ID` or a supervisor (`NO_AUTHORITY`,
  `:283-292`), and refuses ineligible counterparties, closed windows and
  duplicates before any inventory or cash move (`donationPreconditions`,
  `:270-315`). Every rejection returns the input state.
- Aliases normalize for neighbour/lot/quantity/amount/operator, but `productId`
  is admitted by the schema and not read - FB-M1.
- A donation cannot be routed through a sale handler by relabelling: no sale
  tool accepts a neighbour id, and `donate` never calls a sale helper.
- Gap: the donation consumes inventory without checking `haulReservedQuantity`
  or `cropShareReservedQuantity`, which `sellSpotLot` enforces
  (`engine/markets.ts:999-1012`). A lot reserved for a pending haul can be
  donated, leaving the haul order under-supplied - FB-M2.

## Stage 7 - Safety, food-safety and traceability

**Verdict: fully functional.**

- The shared state-derived gate runs at gift time:
  `lotConsumptionBlock(lot, clock, {seed}) ?? neighbourSaleBlock(...)`
  (`registry/community.ts:1452-1467`). It covers hold/withdrawal, residue,
  traceability and soundness for the donation outlet
  (`engine/food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`).
- The lot fallback resolves a passing lot when no explicit lot id is given
  (`resolveDonationLot`, `engine/community.ts:307-330`), so a gift does not
  silently pick a held lot; an explicit id resolves verbatim and reports its
  specific block.
- Rejections are non-destructive with an `enablingTool`
  (`registry/community.ts:1454-1466`); recovery is regrade/recondition through
  the named tool or a hard stop (disposal for refused fruit/flower lots,
  `disposeRefusedLotForDonation`, `:222-262`).
- Observability before the gift: `get_community` neighbour data and lot status
  through the shared food-safety readout; the tool description names the gate.

## Evidence matrix

| Stage | Tool | Schema | Handler | Mutation | Night | Persisted | Invariant | Evidence |
|---|---|---|---|---|---|---|---|---|
| 4 | `donate` | closed fallback schema | `registry/community.ts:1390-1610` | inventory/cash | `communityComplaintsNight` reset | `foodBank` intake | `assertFoodBankIntake` | source-verified |
| 5 | `donate` | same | `donationPreconditions:270` | standing + receipt | none | `foodBank.donations` | duplicate-id check | source-verified |
| 7 | `donate` | same | `:1452-1467` | none on reject | n/a | lot hold state | shared outlet gate | source-verified |
