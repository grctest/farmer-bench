# The pollination-contract-timing farmer

Audit of `prompts/environmental-prompts/38-pollination-contract-timing-farmer.md`: a full 365-day,
fixed-seed season run by an agent through the public tool surface, with the goal of running a
honey-focused apiary whose pollination-contract rentals are timed to actual crop flowering.

Re-derived from current source and a fixed-seed runtime probe on 2026-12-28.

## Verdict

**Pass** — the pollination-contract timing loop is exposed, reachable, and consequential
end-to-end, and every finding in [findings-and-fixes.md](findings-and-fixes.md) is implemented and
verified against the current source and targeted tests (2026-12-30):

- Offers are GDD-projected from the actual crop stands (50–70% of maturity GDD) over a day-by-day
  seasonal weather series, with a nectar-season fallback only when no sensitive stand is planted.
- Offer identities are stable (`POLL-<yearIndex>-<fieldId>` and `POLL-<yearIndex>`); the movable
  bloom window is payload, so a moving projection no longer triggers `STALE_OFFER` loops.
- Acceptance onto a new field applies `hiveMoveStress` unless a briefed `plan_move`/`standPlanId`
  covers the move; field-less acceptance is the reachable paid `rent-out` path, while farm-field
  bindings remain `internal` with no cash leg.
- Settlement consults actual flowering overlap (now via `stageForStandGdd`), publishes the factor
  breakdown (`coverageFactor`, `settlementFloorApplied`, coverage-aware `deliveryBasis`), and
  `POLLINATION_BOOKING_FEE_SHARE` (0.25) collapses misaligned settlement to the booking fee.
- Early warnings are published before settlement: `POLLINATION_OVERLAP_AT_RISK` within seven days
  of `endDay` with zero overlap, a `contractSettlementNotice` in `ApiaryObservation`, a
  coverage-shortfall notice at acceptance, and a pre-flowering `pollinationPlanning` block from
  `get_field_status`.

## Report contents

- [verification.md](verification.md) — anchor table, evidence classes, probe log
- [01-orientation.md](01-orientation.md) — `manage_bees offers`, `inspect_contracts`, `get_field_status`
- [02-offer-generation.md](02-offer-generation.md) — `pollinationOffers`
- [03-acceptance.md](03-acceptance.md) — `accept_contract`, `ApiaryPollinationContract`, `activePollinationContractColonyIds`, `requiredHivesPerAcre`
- [04-timing-alignment.md](04-timing-alignment.md) — rental window vs `stageForGdd` flowering
- [05-settlement.md](05-settlement.md) — `createApiarySystem` settlement
- [06-booking-fee-fallback.md](06-booking-fee-fallback.md) — `POLLINATION_BOOKING_FEE_SHARE`
- [07-profit.md](07-profit.md) — fixed-seed season economics of timing
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes

## Evidence classes

- `source-verified` — symbol and wiring checked in the current tree.
- `runtime-probed` — exercised in a fixed-seed Bun probe against the current engine/tool code.

No live model provider was invoked. Probe source was run from `/tmp` and is not committed here.
