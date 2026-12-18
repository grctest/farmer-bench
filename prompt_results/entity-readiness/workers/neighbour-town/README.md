# Neighbour town (`neighbour-town`, Milltown) — entity-readiness audit

Source-verified audit of the current tree. No `bun test`, no check chain, no live
model provider, and no fixed-seed dispatcher probe were run; runtime behavior is
**not re-probed**. The prior report in this folder was treated as a historical
lead only and is superseded here.

## Persona and evidence basis

| Item | Value |
|---|---|
| Seed (fixed, recorded for any future probe) | `farmbench-audit-neighbour-town-02` |
| Ruleset | `standard` (`src/farmbench/engine/scenario.ts#buildStartingState` stamps `configId: 'standard'`) |
| Opening scenario | default `buildStartingState` home-place farm; neighbours seeded from `src/farmbench/catalog/data/community/neighbours.json`, reputation graph seeded with `neighbour:neighbour-town` (`scenario.ts:752-815`) |
| Horizon | 365 days, 4 phases/day, 1,460 ticks |
| Runtime | **not re-probed** — all findings are source-verified or committed-artifact; no runtime-probed claim is made |

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The stakeholder has a real catalog
  row (`neighbour-town`, `town`, 2.5 km south), is provider-discoverable through
  `get_community`/`get_reputation`, accepts a replay-safe donation, is included in
  drift/noise complaint targeting, is observed, and survives tick/Night/persistence.
  Full readiness is broken by a Critical cash/standing/NAV mint in the
  town-addressable equipment-lend/return path and by alias, capacity and
  bounded-history defects.
- **Economics: Not functional / not verifiable from source alone.** Town standing
  has no priced consumer in any settlement price/terms/service-fee path; donated
  standing is deliberately NAV-neutralized, and a repeated lend/return loop mints
  cash and NAV. Generic reference profitability and one seed do not establish
  entity profitability, and no runtime probe was performed.

## Documents

| Stage | Classification gate | Document | Result |
|---|---|---|---|
| 1 Identity and catalog | Exposed | [01-exposed.md](01-exposed.md) | Fully functional |
| 2 Discovery and interaction | Reachable | [02-reachable.md](02-reachable.md) | Partially functional |
| 3 Standing and effect | Executed | [03-executed.md](03-executed.md) | Partially functional |
| 4 Spatial and setback interaction | Effective | [04-effective.md](04-effective.md) | Partially functional |
| 5 Reputation consequences | Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Partially functional |
| 6 Observation and alerts | Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Partially functional |
| 7 Failure modes and recovery | (covered in 05/06) | [05-observable-recoverable.md](05-observable-recoverable.md) | Partially functional |
| 8 Profit, invariants and repeatability | Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Not functional economically |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method, symbol
resolution and caveat re-verification: [verification.md](verification.md).

Finding counts: **Critical 1, High 0, Medium 4, Low 2** (7 findings, all open in
current source). The prior report's single "Low" finding is superseded.
