# Stage 04 - Autonomy, failure, economics and durability (stages 8, 11, 12, 13)

Evidence class: **source-verified**; no fixed-seed run executed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 8 - Performance, coaching and autonomy

**Verdict: fully functional.**

- The agent can see standing, slots, hours and next actions:
  `get_market_standing` (`registry/market-channels.ts:441`),
  `get_reputation`, `get_elevator_slots`, `get_elevator_matrix` (disposition,
  queue, ticket preview), `get_upcoming_obligations` and the observation slices
  (`engine/observe-views.ts:1490-1560`) with `enablingTool` values.
- Coaching is directional: conforming on-time sales raise reputation, which
  raises the price/terms multiplier; a missed window lowers delivery standing
  and can reach suspension. There is no target or scorecard beyond that.
- Buyer autonomy is simulated: the buyer prices (market mark + terms), docks,
  dries, accepts or rejects, and can suspend. A rejected lot returns unchanged
  state, so it cannot silently recover into cash.

## Stage 11 - Failure modes

**Verdict: partially functional.**

| Named failure | Real | Guard fails safely |
|---|---|---|
| Wet-lot rejection | Yes - `assertLotSaleable`, `ELEVATOR_REJECTED` + `dry_batch` | Yes: no state change |
| Lost/double-booked slot | Yes - capacity check, `SLOT_FULL`; double booking prevented by `bookedDeliveryBu` | Yes: no cash moves |
| Out-of-hours delivery | Yes - `OUT_OF_HOURS` (`logistics.ts:1319-1335`) | Yes |
| Excessive dock/grade haircut | Bounded engine lines; ticket reconciled to cash | Yes: mismatch fails closed |
| Replayed ticket | Yes - persisted id, `ALREADY_SETTLED` | Yes: one payment |
| Missing named buyer ID | Yes - only id strings, no person entity (ELEV-M1) | N/A (reachability gap) |
| Negotiated sale bypass | Yes - no lien/food-safety/severe-moisture gate (ELEV-H1) | **No**: pledged or unsafe lot can settle |

Recovery is actionable through public tools: dry the lot, rebook a slot,
`reopen_negotiation`, `appeal_contract_default` for a listed buyer,
`get_market_standing` for a band blacklist.

## Stage 12 - Economics, invariants and repeatability

**Verdict: not verifiable (economics); supported (invariants/repeatability).**

- Invariants: `runTick` calls `assertStateInvariants` each tick
  (`engine/tick.ts:117`); the ledger refuses unbalanced entries
  (`engine/ledger.ts#postLedgerEntry`); settlement persistence is year-safe and
  the ticket key includes year/day/work order
  (`elevatorSettlementTicketId`, `elevator.ts:1221`).
- Repeatability: a second sale cycle of a second lot on the same day gets a
  distinct ticket; a repeat of the same lot/day is refused. Slots roll over
  seven days and survive the year boundary (`competitor-arena.ts:100-180`).
- Economics (source arithmetic, not a run): price = market mark x grade/quality
  x reputation terms; minus moisture shrink and drying, dockage, freight
  (28 km for the generic buyer destination, 4.2 km for the co-op), queue idle,
  and plus/minus channel premium. The 3 c/bu handling is charged once on the
  haul. Whether one seed profits is undetermined; no 365-day run was executed.

## Stage 13 - Slot and ticket durability across ticks

**Verdict: fully functional.**

- A booked slot is a persisted `scheduled` delivery plus the arena reservation;
  it survives ticks and is refreshed daily with the farm reservation preserved
  (`competitor-arena.ts:143-146`).
- An issued ticket is persisted in `state.elevator.settlements`
  (`elevator.ts:1243`) and checked before any second post; the settlement key is
  year/day/work-order derived, so it survives the year boundary without replay
  or duplication.
- `assertStateInvariants` rejects a duplicated settlement id through the
  persisted-list invariants (`engine/state/invariants-advanced-systems.ts`
  elevator settlement checks; `assertStateInvariants` at
  `engine/state/invariants.ts`).
- The `neg-buyer-standard` boundary (4 rounds, 1.5% initial / 1% per round,
  20% relationship weight, 10% reservation spread, 5-day expiry) is published in
  the catalog (`catalog/data/negotiation/profiles.json:20-37`) and the session
  view publishes `maxRounds`, `expiresYearIndex/Day` and `relationshipScore`
  while redacting the reservation price
  (`registry/advanced-systems-negotiation.ts:8-45`). A missed expiry is
  recoverable with `reopen_negotiation` (`registry/leases.ts:695-760`).
