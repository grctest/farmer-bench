# Neighbour town (Milltown) — entity readiness audit

Audit of `neighbour-town` (Milltown, `kind: town`, 2.5 km south, `DONATION_COUNTERPARTY_KINDS` member) for `prompts/plan-prompt/workers-18-neighbour-town.md`. Re-derived from current source on 2026-12-30.

## Verdict

**Functional (all findings implemented and runtime-verified)**

- **Technical support:** complete — every finding (TWN-C1, TWN-M1..M5, TWN-L1..L3) is fixed in `src/` and covered by `tests/unit/entity-readiness/workers-neighbour-town.test.ts` (18 tests, 0 failures): equipment lend/return can no longer mint cash/standing (cooldown + one-shot standing + capacity withdrawal + Night overdue sweep), town standing prices `pay_town_permit` through `communityTermsMultiplier`, `get_reputation` resolves bare neighbour ids, `donate` honours `productId`, donation receipts are bounded at 500, per-outlet daily intake windows are separate, the observation publishes per-neighbour `band`/`nextEnablingTool`, a closed window reports `PHASE_NOT_ALLOWED`, and an invariant couples neighbour standing to its reputation mirror.
- **Economic result:** the town now has an explicit priced consumer (`pay_town_permit` subtracts `TOWN_PERMIT_BASE_FEE_CENTS × termsMultiplier`, cheaper for a friendlier town) alongside the farm-wide agritourism coupling. It remains a cost centre by design (donations and permits are expenses); there is no town-specific revenue outlet.

Audit parameters: seed `workers-18-neighbour-town`, ruleset `standard`, opening `buildStartingState(catalog)`, horizon 365 days / 1,460 phases. Evidence class: initially `source-verified`; the post-implementation checks are `runtime-probed` (see [verification.md](verification.md)).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md) — TWN-C1, TWN-M1..M5, TWN-L1..L3
- [01-exposed.md](01-exposed.md) — identity and catalog
- [02-reachable.md](02-reachable.md) — discovery and interaction
- [03-executed.md](03-executed.md) — standing and effect
- [04-effective.md](04-effective.md) — spatial and setback interaction
- [05-observable-recoverable.md](05-observable-recoverable.md) — reputation consequences
- [06-settled-durable.md](06-settled-durable.md) — observation and alerts
- [07-repeatable-economical.md](07-repeatable-economical.md) — failure modes and recovery
- [08-profit-invariants-repeatability.md](08-profit-invariants-repeatability.md) — profit, invariants and repeatability

## Evidence summary

| Check | Result |
|---|---|
| Catalog record (`neighbour-town`, 2.5 km south, town) | present (`source-verified`) |
| `DONATION_COUNTERPARTY_KINDS` member | yes (`town`) |
| Seeded reputation key | `neighbour:neighbour-town` |
| Source anchors | 17 checked, 0 missing |
| lat.md references | 10 checked, 0 unresolved |
| Runtime probes | 1 test file, 18 tests pass (`tests/unit/entity-readiness/workers-neighbour-town.test.ts`) |

## Method

- Evidence classes: `source-verified` for the audit claims, `runtime-probed` for the post-implementation regressions.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence, export status and matching lines across `src/`.
- Every cited `lat.md` path and anchor was checked against the current documentation tree.
- The equipment lend/return mint, the fabricated neutral reputation, the `donate` `productId` alias, the receipt-window break, the missing observation band/enabling tool, the shared daily intake pool, the standing-mirror gap and the closed-window code are all closed by targeted regressions in `tests/unit/entity-readiness/workers-neighbour-town.test.ts`.
