# Field verification inspector — standalone FarmBench audit

**Entity under audit:** the `field_verification_inspector` verification service only — `verify_field`, its eight check kinds, the `verify_ecosystem_credits` operations-log evidence gate, rework hours, and the 5,000¢ clean-audit credit. Everything else is out of scope except where a check directly depends on it.

**Overall verdict: Partially functional.** The service is exposed once, executes a real handler, compares persisted work-order effect data against `COMBINE_BOUNDS`/`SPRAYER_BOUNDS`, planter depth and skill, persists PASS/ISSUE outcomes, prices several downstream responses, and moves book NAV by 5,000¢ when every gate is clean. It is not a fully settled, observable, or trustworthy loop: the credit never posts to cash or the ledger, two check kinds grade caller-supplied readings instead of persisted truth, the quality gates are graded on caller-chosen inspector resources rather than the resources that did the work, a check can PASS on a work order that never completed, and no agent-facing tool exposes verification outcomes or audit readiness.

**Technical support: Partially functional** — the dispatcher path and engine evaluation are live, but the Effective, Observable+recoverable, and Settled+durable gates are not satisfied.
**Economic result: Partially viable / not proven** — the 5,000¢ credit is a real NAV bucket but not cash; it is cheaply earnable (one clean owner-inspected check can qualify), while rework costs re-post on repeated calls across rounds. No fixed-seed 365-day probe was run, so no profitability claim is made.

## Method and evidence policy

- Seed / ruleset / opening / horizon: **not probed**. Design frame is the `standard` ruleset, canonical opening, 365-day / 1460-tick horizon (`src/farmbench/core/calendar.ts`). No seed-specific evidence is used; no `bun test`, full check chain, live provider, or dispatcher probe was run.
- Every material claim is labelled `source-verified` (read from current `src/`), `committed-artifact` (dated design doc/README/CHANGELOG), `runtime-probed` (none here), or `historical` (prior remediation note).
- Source-first: findings were formed from current `src/` before consulting prior audits; no prior audit folder contained this entity, so no prior finding IDs were inherited.
- The `lat` CLI was unavailable on PATH and semantic `lat_search` returned no results; grounding used `lat.md` direct reads and source grep, per the prompt's fallback.
- Gate set applied per stage: Exposed, Reachable, Executed, Effective, Observable+recoverable, Settled+durable, Repeatable+economical.

## Stage documents

| Stage | Document | Stage verdict |
|---|---|---|
| 1. Identity, service ID and discovery | [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | Partially functional |
| 2. What it does vs what it records | [stage-02-effective-outcome-vs-record.md](stage-02-effective-outcome-vs-record.md) | Partially functional |
| 3. Best time to engage | [stage-03-best-time-to-engage.md](stage-03-best-time-to-engage.md) | Partially functional |
| 4. Worst time and gate consequences | [stage-04-worst-time-and-gate-consequences.md](stage-04-worst-time-and-gate-consequences.md) | Partially functional |
| 5. Booking, lead time and capacity | [stage-05-booking-lead-time-capacity.md](stage-05-booking-lead-time-capacity.md) | Partially functional |
| 6. Pricing and reputation | [stage-06-pricing-and-reputation.md](stage-06-pricing-and-reputation.md) | Partially functional |
| 7. Service quality and gates | [stage-07-service-quality-and-gates.md](stage-07-service-quality-and-gates.md) | Partially functional |
| 8. Cancellation, penalties, failure modes | [stage-08-cancellation-penalties-failures.md](stage-08-cancellation-penalties-failures.md) | Partially functional |
| 9. Interaction with fields, herds, machines, staff | [stage-09-interaction-with-fields-herds-machines-staff.md](stage-09-interaction-with-fields-herds-machines-staff.md) | Partially functional |
| 10. Settlement, ledger and NAV | [stage-10-settlement-ledger-nav.md](stage-10-settlement-ledger-nav.md) | Not functional (credit settlement) |
| 11. Standing and reputation | [stage-11-standing-and-reputation.md](stage-11-standing-and-reputation.md) | Partially functional |
| 12. Profit and repeatability | [stage-12-profit-and-repeatability.md](stage-12-profit-and-repeatability.md) | Not verifiable (economic) |
| 13. Invariants, guard paths, 365-day durability | [stage-13-invariants-guard-paths-365-day.md](stage-13-invariants-guard-paths-365-day.md) | Partially functional |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings (0 Critical / 4 High / 6 Medium / 3 Low) with exact file/symbol fixes and positive + negative regression scenarios.
- [verification.md](verification.md) — verdicts, evidence-class ledger, what was and was not verified, and the un-run probe list.

## Top findings by ID

- **FVI-01 (High)** — 5,000¢ clean-audit credit never posts to cash or the ledger; NAV bucket only.
- **FVI-02 (High)** — `feed_audit` and `bin_probe` grade caller-supplied readings, not persisted truth.
- **FVI-03 (High)** — skill/condition/calibration gates use the caller-chosen inspector's resources, not the work's resources.
- **FVI-04 (High)** — a check can PASS on a `proposed`/incomplete work order.
- **FVI-05 (Medium)** — no agent-facing verification/credit/readiness status surface.
