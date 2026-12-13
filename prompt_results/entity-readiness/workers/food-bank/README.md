# Food bank audit (Milltown Food Bank)

Entity: `neighbour-foodbank` ("Milltown Food Bank", kind `food_bank`, 3.1 km
south, standing 50) and the non-cash donation outlet it provides through
`donate`.

## Overall verdict: Partially functional

- **Technical support: present, with three material gaps.** The donation loop is
  real: catalog identity, owner authorization, intake window and daily cap,
  food-safety/traceability gate, replay-safe receipts, bounded persisted
  standing, NAV neutralization and Night reset all exist and are wired. The
  handler ignores a schema-admitted `productId` alias (FB-M1), skips haul and
  crop-share reservations (FB-M2), and keeps donation history forever against a
  hard invariant ceiling (FB-M3).
- **Economic viability: not verifiable from source alone.** A donation has no
  cash or receivable and its standing points are explicitly neutralized in NAV
  (`engine/scoring.ts:663-688`), so the outlet books no NAV return while
  forgoing the lot's sale value. Its only return is local terms standing, which
  is not a NAV quantity. No fixed-seed run was executed; profitability is not
  established.

No runtime probe was performed. Every claim is **source-verified** or
**committed-artifact**; runtime behaviour is **not re-probed**.

## Fixed evidence setup

Seed 42, current shipped ruleset, opening scenario "standard diversified farm",
horizon 365 days.

## Documents

| Document | Section-3 stages |
|---|---|
| [stage-01-identity-conditions-standing.md](./stage-01-identity-conditions-standing.md) | 1 identity, 2 best/worst conditions, 3 standing credential |
| [stage-02-capacity-assignment-safety.md](./stage-02-capacity-assignment-safety.md) | 4 intake limits, 5 assignment/delegation, 7 food safety/traceability |
| [stage-03-noncash-boundary-duty-channels.md](./stage-03-noncash-boundary-duty-channels.md) | 6 no cash/standing only, 9 unsellable-but-sound duty, 10 sale-channel separation |
| [stage-04-behaviour-failure-durability.md](./stage-04-behaviour-failure-durability.md) | 8 autonomy/coaching, 11 failure modes, 12 economics/invariants, 13 durability |
| [findings-and-fixes.md](./findings-and-fixes.md) | ranked findings with fixes and regressions |
| [verification.md](./verification.md) | evidence classes, setup, limits |

## Core loop

`get_community` -> `donate` (product or cash) with an explicit `actingAs` ->
shared food-safety gate -> daily intake cap -> inventory transfer + persisted
donation receipt + bounded standing -> Night reset of the daily window ->
`get_community` shows the record and standing. No sale channel is involved and
no settlement ticket is produced.
