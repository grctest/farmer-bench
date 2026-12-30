# landlord Hansen — FarmBench individual-entity audit

Audit of the single stakeholder `landlord-hansen` (landlord Hansen, the named lessor of
40 acres behind `LeaseAgreement.landlordId`) for `prompts/plan-prompt/workers-19-landlord-hansen.md`.

Re-derived from the current `src/` and `lat.md/` tree on **2026-12-30**. Source-first; no
prior `agent-readiness*` / `code-quality*` audit was used to establish current status.

## Verdict

**Partially functional**

- **Technical support**: partial — the catalog record, reputation key, seeding, reads,
  persistence, invariants and NAV bucket all exist (`source-verified`), but the two
  consequential lease mechanisms (day-185 renewal, rent renegotiation) do not fire for
  the opening lease and the renegotiation decision tool cannot be dispatched
  (`source-verified`). No runtime probe was authorised or run.
- **Economic result**: not established — no fixed-seed 365-day dispatcher run was
  executed. Source arithmetic shows the standing bucket is worth 400 c/point and that
  the advertised renegotiation path would be repeatable; this is evidence of an
  imbalance, not a measured profit.

## Fixed persona parameters

| Parameter | Value |
|---|---|
| Seed | `landlord-hansen-entity-2026` |
| Ruleset | `realism_v1` (sole shipped ruleset) |
| Opening scenario | `standard` (canonical starting state, `buildStartingState`) |
| Horizon | one 365-day crop year (1,460 ticks, days 1..365) |
| Entity id | `landlord-hansen` |
| Opening lease | `home_place_40`, 40 acres, `landlordId: landlord-hansen` |

## Evidence classes

- `source-verified` — read directly from the current tree in this pass.
- `committed-artifact` — an existing committed test/fixture (dated evidence, not proof of today's runtime).
- `historical` — a prior report; used only for finding IDs, never for status.
- `runtime-probed` — **none**. No fixed-seed dispatcher probe and no live provider were run.

## Report contents

- [verification.md](verification.md) — evidence matrix, anchors, commands, what was not re-probed
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [01-exposed.md](01-exposed.md) — Exposed gate · Stage 1 Identity and catalog
- [02-reachable.md](02-reachable.md) — Reachable gate · Stage 2 Discovery and interaction
- [03-executed.md](03-executed.md) — Executed gate · Stage 3 Standing and effect
- [04-effective.md](04-effective.md) — Effective gate · Stage 4 Spatial and setback interaction
- [05-observable-recoverable.md](05-observable-recoverable.md) — Observable/recoverable gate · Stage 5 Reputation consequences
- [06-settled-durable.md](06-settled-durable.md) — Settled/durable gate · Stage 6 Observation and alerts
- [07-repeatable-economical.md](07-repeatable-economical.md) — Repeatable/economical gate · Stage 7 Failure modes and recovery
- [08-profit-invariants-repeatability.md](08-profit-invariants-repeatability.md) — Stage 8 Profit, invariants and repeatability

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass (source) | `landlord-hansen` catalog row + `NAMED_LANDLORD_ID` + seeded reputation key |
| Reachable | Partial | tools registered and phase-admitted; `decide_rent_renegotiation` fails closed schema validation |
| Executed | Partial | handlers exist and mutate; the decision tool is undispatchable; opening lease skips renewal |
| Effective | Partial | standing prices renewal rent, renegotiation and NAV; creation price ignores standing |
| Observable / recoverable | Partial | observation publishes standing band; no landlord-specific next enabling tool; missed notice has no consequence |
| Settled / durable | Pass (source) | reputation graph persisted and invariant-checked; `landlordStandingCents` in NAV |
| Repeatable / economical | Fail | renegotiation is self-approved and unbounded; opening lease renewal never fires |

