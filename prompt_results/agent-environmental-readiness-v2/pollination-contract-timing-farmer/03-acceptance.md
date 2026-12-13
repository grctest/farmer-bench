# Stage 3 - Acceptance: is the contract live and tracked?

Verdict: **WORKS** for tracking; **PARTIAL** because acceptance moves hives for free.

## Evidence

- `accept_contract` (`registry-apiary-contracts.ts` 346-578) validates the
  offer against a freshly generated list (351-359), refuses observation-only or
  already-started windows (399-413), validates `hiveCount` against `maxHives`
  (414-427), reserves live colonies not already reserved (428-450), refuses a
  duplicate deposit via once-key or persisted marker (452-466), charges a 25%
  booking deposit (`feeDepositCents`, 467-480; `POLLINATION_BOOKING_FEE_SHARE`,
  `apiary-booking-fee.ts` 4), persists an `ApiaryPollinationContract`
  (481-504), and writes a hive seam `fieldId` for every contracted colony
  (505-519).
- `activePollinationContractColonyIds` (`bees.ts` 761-777) returns the colony
  ids reserved by accepted contracts inside their window; `effectiveHives`
  callers exclude them (e.g. `agronomy.ts` 1260), and harvest excludes them
  (`registry-apiary-harvest.ts` 93-100).
- `ApiaryPollinationContract` (`bees.ts` 381-416) carries the window, fee,
  colony ids, acceptance stamp, status, risk label, acres/required hives,
  coverage shortfall, direction, field/crop, bloom overlap, delivery basis and
  settlement fields.

## What is broken for an agent

Acceptance silently relocates the hives onto the contracted field: the seam
`fieldId` is overwritten (507-519) with no `repositionCost`, no
`hiveMoveStress` and no notice, unlike `manage_bees place/reposition` which
charge and stress a move (`registry-livestock-bees-actions.ts` 137-168,
1294-1304). An agent gets a free, consequence-free move by accepting a
contract. See F38-02.

## Fix

- Charge the reposition cost/stress (or require the hives to be already
  seamed to the field) on acceptance, and emit a hive-move notice (F38-02).
