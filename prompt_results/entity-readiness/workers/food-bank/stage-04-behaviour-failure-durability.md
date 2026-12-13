# Stage 04 - Autonomy, failure, economics and durability (stages 8, 11, 12, 13)

Evidence class: **source-verified**; no fixed-seed run executed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 8 - Performance, coaching and autonomy

**Verdict: fully functional.**

- The agent sees standing and the record: `get_community` returns every
  neighbour's standing, band, complaints and `pricedStanding`, plus the intake
  window, remaining units and every persisted `DonationRecord`
  (`engine/community.ts:476-560`).
- The next enabling action is named in every rejection
  (`get_community`, `end_phase`, `end_day`, `delegate_work_order`, the
  food-safety tool).
- Consistent safe donations raise standing up to a bounded 100-point donated
  pool per neighbour (`registry/community.ts:340-346`); the food bank's
  autonomy is simulated - it caps daily intake, refuses unsafe lots and refuses
  out-of-window gifts, so a failed unsafe donation never improves standing
  (the refusal returns before `commitDonation`).

## Stage 11 - Failure modes

**Verdict: fully functional (guards), with one history-growth defect.**

| Named failure | Real | Guard fails safely |
|---|---|---|
| Cash mint from donation | No | Product gift posts nothing; cash gift posts an outflow (`charity` debit) |
| Double-sale of the same lot | Partial | Inventory consumed once; replay id refused. A pending-haul reservation is not protected (FB-M2) |
| Unsafe/untraceable lot accepted | Yes - refused by the shared gate | Yes: no inventory or standing change |
| Replayed standing gain | Yes - duplicate transfer id | Yes: `DUPLICATE_DONATION` |
| Capacity breach | Yes - capped | Yes: `INTAKE_CAPACITY_EXCEEDED` with `end_day` |
| History ceiling | Yes - 10,000 receipts then invariant throw | **No**: no pruning path (FB-M3) |

Recovery is actionable: wait for the next day, use `end_phase`/`end_day`,
regrade/recondition through the named tool, or hard-stop with disposal.

## Stage 12 - Economics, invariants and repeatability

**Verdict: not verifiable (economics); supported (invariants/repeatability).**

- Invariants: `assertStateInvariants` runs every tick (`engine/tick.ts:117`);
  `assertFoodBankIntake` validates the intake state and receipt uniqueness
  (`invariants-community.ts:71-120`); `postLedgerEntry` keeps cash gifts
  balanced.
- Repeatability: a second donation of a different lot on the same day works
  (distinct source id); the same lot/day is refused; the daily window resets
  each Night; the receipt and standing survive the year boundary.
- Economics (source arithmetic): a product donation has zero cash return and
  zero NAV return (standing neutralized), while forgoing the lot's sale value;
  a cash gift has negative cash return. The only return is the neighbour
  standing used by `communityTermsMultiplier` on local trades (`0.95 + s/1000`
  for sale prices, `1 - (s-50)/1000` for purchase terms,
  `engine/community.ts:142-160`). Whether that indirect return exceeds the
  forgone sale value in one seed is undetermined - no 365-day run was executed.

## Stage 13 - Donation record durability across ticks

**Verdict: fully functional.**

- A donation writes a persisted `DonationRecord` in
  `extendedSystems.foodBank.donations` (`engine/state/community-state.ts:74-91`)
  which survives the Night reset (`engine/community.ts:341-356`) and the year
  boundary (no year-scoped reset).
- `get_community` reflects the standing gain (`pricedStanding`, band,
  `donationStandingPoints`).
- `assertFoodBankIntake` rejects a duplicate `transferId` in the persisted
  history (`invariants-community.ts:96-120`), which is the "no second standing
  gain for the same transfer" guard; together with the handler's
  `DUPLICATE_DONATION` refusal it prevents a replay.
- The record is a plain intake receipt, never a `buildSettlementTicket`
  receivable: it has no ticket id, net cents or settlement line, and no sale
  helper is called.
- Spatial identity: `neighbour-foodbank` is 3.1 km south in the catalog
  (`neighbours.json:58-67`), a real nearby neighbour distinct from the town
  (2.5 km) and the co-op (4.2 km north).
