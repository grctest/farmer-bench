# Neighbour town (Milltown) — entity readiness audit

Audit of `neighbour-town` (Milltown, `kind: town`, 2.5 km south, `DONATION_COUNTERPARTY_KINDS` member) for `prompts/plan-prompt/workers-18-neighbour-town.md`. Re-derived from current source on 2026-12-30.

## Verdict

**Partially functional**

- **Technical support:** partial — the town is a real catalog id and donation counterparty, discoverable through `get_community`/`buildObservation`, with a persisted standing that flows through the invariant hub and across seasons. Blocked by a Critical equipment lend/return cash+standing mint (`TWN-C1`), a fabricated neutral reputation for a bare id (`TWN-M2`), a schema/handler alias mismatch on `donate` (`TWN-M3`), unbounded receipt growth (`TWN-M4`) and an observation that omits the per-neighbour band/enabling tool (`TWN-M5`).
- **Economic result:** no town-specific priced outlet exists — donating to the town is a pure cost and its standing is neutralised in NAV, only lifting the farm-wide average (agritourism). Separate from technical support, the entity is not independently profitable; no runtime probe was run.

Audit parameters: seed `workers-18-neighbour-town`, ruleset `standard`, opening `buildStartingState(catalog)`, horizon 365 days / 1,460 phases. Evidence class: `source-verified`; no `runtime-probed` claims.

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
| Runtime probes | 0 |

## Method

- Evidence classes: `source-verified` for every claim; no `runtime-probed` claims.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence, export status and matching lines across `src/`.
- Every cited `lat.md` path and anchor was checked against the current documentation tree.
- Source-derived arithmetic was used to show the equipment double-mint and the 10,000-receipt invariant break; neither proves a dispatcher path succeeds.
