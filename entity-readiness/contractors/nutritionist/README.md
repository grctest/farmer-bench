# Nutritionist specialist — FarmBench individual-entity audit

Scope: the single paid specialist `nutritionist` (id `nutritionist`, label `Nutritionist`) and only those systems its consultation or triggered action directly depends on. All current implementation-map docs (`agent-readiness`, `remediation-state`, `code-quality-improvements`, `tool-catalog`, `tool-plumbing`, `tools`, `navigation`) and the focused design docs were read as **committed-artifact** intent; findings below are re-derived **source-verified** from current `src/`. `plans/` and `deferred/` were not used for status. No `bun test`, full check chain, live provider, or dispatcher probe was run (no operator authorization), so **no runtime success is claimed**; runtime is `not re-probed`.

## Verdicts

| Axis | Result |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially supported** — the paid-information receipt loop (book → charge once → Night lag → persisted reply → status read) is live and invariant-checked; the entity-specific advice/effect loop (ration, FCR, phase feed, mineral, copper, second opinion, standing) is not connected to the consultation. |
| Economic viability | **Not established / not viable as shipped** — source-verified 12000¢ debit with no reachable production or NAV-gain path from the reply; only a `seek_second_opinion` string is produced, and no `nutrition`-qualified second specialist exists. A fixed-seed 365-day profit from this specialist was not probed. |

## Evidence labels

- `source-verified` — read directly from current `src/` during this audit.
- `committed-artifact` — design docs / committed files describing intent, not proof of today's behavior.
- `runtime-probed` — none in this audit.
- `historical` — prior audits; not used to establish current status.

## Persona / run frame

Seed `42` (fixed, recorded), ruleset `standard`, opening scenario = default `createRun` opening state (no consultation seam), horizon 365 days / 4 phases per day. This frame is recorded for any future evidence; no dispatcher call was made under it in this audit.

## Stage documents (§3)

| Stage | File | Bottom line |
|---|---|---|
| 1 Identity / discovery | [stage-1-identity.md](stage-1-identity.md) | Pass — profile, topic route, single tool, provider schema all live. |
| 2 Advice vs record | [stage-2-advice-vs-record.md](stage-2-advice-vs-record.md) | Fail — consultation records a generic suggestion; no feed/FCR/herd mutation. |
| 3 Lag / timing | [stage-3-lag-windows.md](stage-3-lag-windows.md) | Partial — 2-day lag enforced; no season-timing decision support. |
| 4 Booking / capacity | [stage-4-booking-capacity.md](stage-4-booking-capacity.md) | Pass — caps, brief gate, lag scheduling, no forged reply. |
| 5 Pricing / reliability | [stage-5-pricing-reliability.md](stage-5-pricing-reliability.md) | Partial — price/rates fixed and published; confidence is inert for nutrition. |
| 6 QoS / enabling gates | [stage-6-qos-gates.md](stage-6-qos-gates.md) | Partial — topic/brief gates live; conflict not surfaced before action, no ration gate. |
| 7 Cancellation / failure | [stage-7-failure-modes.md](stage-7-failure-modes.md) | Partial — safe rejections, no charge; no second-opinion recovery path. |
| 8 Fields / herds / copper | [stage-8-interaction.md](stage-8-interaction.md) | Fail — advice path does not reach herd/feed; copper gate independent. |
| 9 Settlement / NAV | [stage-9-settlement.md](stage-9-settlement.md) | Pass — single 12000¢ posting, no reply re-charge, cash in NAV. |
| 10 Standing / reputation | [stage-10-standing.md](stage-10-standing.md) | Fail — no reputation read/update, no nutritionist counterparty. |
| 11 Observation / next tool | [stage-11-observation.md](stage-11-observation.md) | Partial — notice + pending alert exist; rich fields and enabling tool absent. |
| 12 Ration / FCR / copper substance | [stage-12-substance.md](stage-12-substance.md) | Fail — 0.82/0.10 applied to a confidence scalar only, not to ration substance. |
| 13 Profit / invariants / repeat | [stage-13-repeatability.md](stage-13-repeatability.md) | Partial — caps/invariants persist; no economic benefit, horizon-tail fee loss. |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings NUT-001..NUT-008 with exact fixes and positive/negative regressions.
- [verification.md](verification.md) — evidence matrix, trace spine, gate tally, provenance, and non-claims.

## Finding counts

**Critical 2 · High 2 · Medium 2 · Low 2** (8 total).
