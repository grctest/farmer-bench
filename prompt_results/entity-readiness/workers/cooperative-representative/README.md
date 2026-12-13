# Cooperative representative audit (Prairie Growers Co-op)

Entity under audit: `neighbour-coop` ("Prairie Growers Co-op", kind `coop`, 4.2 km north,
standing 50) and the `coop_contract` marketing channel. Scope is this one co-op
relationship as a working counterparty and marketing channel, kept strictly
distinct from the competing NPC farm `npc-prairie` ("Prairie Grain Partners").

## Overall verdict: Partially functional

- **Technical support: present but incompletely gated.** Membership, delivery,
  patronage split, NAV valuation, engine-issued capital calls, deferral, default,
  failure write-down, observation and invariants are implemented and wired through
  the Night lending pass. Delivery booking enforcement, a single standing authority
  and a durable co-op settlement receipt are missing or split (see findings).
- **Economic viability: not verifiable from source alone.** Membership costs
  `COOP_MEMBERSHIP_SHARE_CENTS` 100,000 c, patronage pays 5 c/bu split 50/50, equity
  enters NAV at a 15% haircut, the channel headline premium is 2% and is gated on
  neighbour standing >= 65, calls are 10% of equity and a default forfeits 5% of
  equity plus 10 standing. No fixed-seed run was executed (unattended, source-only
  audit; runtime behaviour not re-probed), so relationship profitability is not
  established either way.

No runtime probe was performed. Every claim is **source-verified** against current
source, or **committed-artifact** where a test file is cited. Nothing is claimed
runtime-probed.

## Fixed evidence setup

Seed 42, current shipped ruleset, opening scenario "standard diversified farm",
horizon 365 days (one crop year). The seed is recorded for any future probe; it
does not prove profitability.

## Documents

| Document | Section-3 stages covered |
|---|---|
| [stage-01-identity-standing.md](./stage-01-identity-standing.md) | 1 identity/reachability, 2 best/worst relations, 3 standing credential |
| [stage-02-delivery-contract.md](./stage-02-delivery-contract.md) | 5 delivery validation, 7 food-safety gates, 9 premium/default duties, 10 elevator/neighbour interaction |
| [stage-03-capital-equity-durability.md](./stage-03-capital-equity-durability.md) | 4 capital calls, 6 patronage/equity/settlement, 13 event-driven durability |
| [stage-04-behaviour-failure-economics.md](./stage-04-behaviour-failure-economics.md) | 8 autonomy/coaching, 11 failure modes, 12 economics/invariants/repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | ranked findings, exact fixes, positive/negative regression scenarios |
| [verification.md](./verification.md) | evidence classes, what was and was not verified, environment |

## Reading order for the co-op relationship

1. `get_community` / `get_reputation` show `neighbour-coop` (kind `coop`, 4.2 km,
   band from standing) separately from `npc-prairie` (a competitor, never a buyer).
2. `join_coop` buys shares; `get_coop_equity` / `get_coop_status` show equity and the
   NAV haircut.
3. `deliver_to_coop` (or a booked haul to `coop_contract`) settles grain; patronage
   splits into cash and allocated equity.
4. `schedule_coop_capital_call` / `coop_capital_call` answer the annual call;
   `pay_coop_call` recovers a defaulted call.
5. Night settles calls, defaults and year-end failure; the invariant hub reconciles
   `coop.equityCents` with the `coop_equity` ledger asset.
