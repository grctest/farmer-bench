# Field verification inspector — entity readiness audit

Audit of the `field_verification_inspector` service (`verify_field`, `verify_ecosystem_credits`, `get_verification_status`) against the current `src/` tree and `lat.md/` docs on 2026-12-28.

## Verdict

**Fully functional (post-implementation, 2026-12-31).**

- **Technical support: Fully functional.** All sixteen findings (FVI-01..FVI-16) are implemented and verified against the current `src/` tree and covered by targeted regression tests. Every check kind compares persisted effect/state data, grades the work's own machine/operator, detects overdue calibration, binds missing-record evidence to the inspected order, scopes bin-probe moisture to the inspected field, books downstream penalties once per work order/check/year, and completes without consuming farm capacity. `get_verification_status` publishes the gate thresholds and a pre-flight readiness verdict, and the chain-audit gate is reachable from real play and operations-log evidence.
- **Economic result: Viable.** The 5,000¢ clean-audit credit is reachable once the current-year checks all pass, operations-log coverage is 100%, and the lifecycle chain duties are complete (`cleanAuditCreditCents` verified by `FVI-01` and `FVI-05` regression tests). A single `ISSUE_FOUND` or missing record blocks the credit, and a later PASS recheck after rework clears it. No runtime 365-day probe was executed in this implementation pass; the results are source- and test-verified.

### Original audit verdict (2026-12-28, preserved as history)

**Partially functional.**

- **Technical support: Partially functional.** The two service tools are registered once, exported, phase-reachable and backed by real handlers and persisted outcomes. Most check kinds compare persisted work-order effect data against combine/sprayer/planter bounds. However the advertised 5,000¢ clean-audit credit is structurally unreachable (FVI-01), the `stand_count` ISSUE path produces an invariant-invalid replant order (FVI-02), machine/skill gates grade the verifier rather than the original work (FVI-03), the missing-record gate binds to the newest work order instead of the inspected one (FVI-04), and `calibration_check` cannot detect an overdue calibration (FVI-05).
- **Economic result: Not viable as specified (source-derived).** `cleanAuditCreditCents` can only return 5,000¢ when `verificationFieldsFor(state).auditReady` is true, and `auditReady` requires `chainAuditReport(state).traceable`, which cannot become true across the published lifecycle chains. Even if that were fixed, no source writer sets `reworkComplete`, so one ISSUE_FOUND blocks the credit for the rest of the crop year. No runtime probe was performed.

## Fixed audit coordinates (declared, not executed)

| Item | Chosen value |
|---|---|
| Seed | `audit-fvi-2026-12-28` |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 4 phases / 1,460 ticks |
| Difficulty / observability | `standard` / `full` (engine defaults) |
| Runtime probe | **not run** (no explicit operator authorization) |

## Evidence classes

- **source-verified** — re-derived from the current source in this audit (all reachable claims below).
- **committed-artifact** — dated generated evidence, not re-checked as behaviour.
- **runtime-probed** — none in this pass.
- **historical** — prior reports, not used as current status.

Static schema inspection of `exportToolSchemas()` was run against the current registry; it is recorded as source-verified schema evidence, not a dispatcher probe.

## Findings summary

| ID | Severity | Summary |
|---|---|---|
| FVI-01 | Critical | Clean-audit credit gate is unreachable: `auditReady` requires chain `traceable`, which no state path can satisfy |
| FVI-02 | Critical | `stand_count` ISSUE_FOUND creates a replant `plant_crop` order with `seedUnits: 0`, rejected by invariants and rolling back the whole check |
| FVI-03 | High | Verification grades the caller-selected verifier machine/skill, not the original work's released bindings |
| FVI-04 | High | Missing-record evidence is bound to the newest matching order, not the selected prior order |
| FVI-05 | High | `calibration_check` is a guaranteed PASS; overdue calibration is never visible to it |
| FVI-06 | High | `openIssue` / `yearMissingRecords` cannot clear: the `reworkComplete` clearing predicate has no source writer |
| FVI-07 | Medium | Bin-probe moisture is not scoped to the inspected harvest/field lot |
| FVI-08 | Medium | Repeating a failing check on later days re-charges downstream penalties |
| FVI-09 | Medium | Standalone audits bypass capacity while field checks consume machine/operator capacity |
| FVI-10 | Medium | Gate thresholds/readiness are not published through provider-visible tools |
| FVI-11 | Medium | A failed ecosystem-credits claim marks the record rejected for the whole year |
| FVI-12 | Medium | `get_verification_status` can show `issues: 0` while `auditReady` stays false |
| FVI-13 | Low | `lat.md/compliance-trade.md` undercounts check kinds as six (code has eight) |
| FVI-14 | Low | Exported `verify_field` schema has a dead `anyOf` branch for unlisted `workOrderId` and advertises ignored caller readings |
| FVI-15 | Low | Standalone audits still require a complete prior work order they do not read |
| FVI-16 | Low | Description advertises uniformity fixes for check kinds with no downstream effect |

See [findings-and-fixes.md](findings-and-fixes.md) for exact fixes and positive/negative regression scenarios.

## Report contents

- [verification.md](verification.md) — source anchors, static schema evidence, probe status, reproducibility notes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios
- [01-identity-discovery.md](01-identity-discovery.md) — service identity, registry, schema and discovery
- [02-behavior.md](02-behavior.md) — recorded outcome vs real effect and gates
- [03-best-time.md](03-best-time.md) — condition, dig-skill and moisture gates
- [04-worst-time.md](04-worst-time.md) — incomplete work, stale data, poor skill, wet grain
- [05-booking-capacity.md](05-booking-capacity.md) — idempotency, rework, capacity, retries
- [06-pricing-reputation.md](06-pricing-reputation.md) — 5,000¢ credit and caller/standing control
- [07-service-quality-gates.md](07-service-quality-gates.md) — eight check-kinds, bounds and ecosystem evidence
- [08-failure-modes.md](08-failure-modes.md) — rejections, rework paths, penalties, rolling back
- [09-interactions.md](09-interactions.md) — fields, herds, machines, staff and work orders
- [10-settlement-nav.md](10-settlement-nav.md) — ledger, cash, NAV, scoring, year boundary
- [11-standing.md](11-standing.md) — standing and reputation effects
- [12-profit-repeatability.md](12-profit-repeatability.md) — economic reconciliation and repeat cycles
- [13-invariants-durability.md](13-invariants-durability.md) — invariants, guard paths and 365-day durability

## Method and limits

- Source-first audit: `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → handler → engine mutation → persisted state/invariants → observation → ledger/NAV → scoring.
- No `bun test`, full check chain or live model provider was run.
- No `src/`, test, catalog, config or `lat.md/` file was modified.
- `prompt_results/.../prior/` and `probes/` were left untouched (none present).

## Implementation pass (2026-12-31)

All sixteen findings were implemented and verified; see the appended "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md) and the updated commands in [verification.md](verification.md). Key changes:

- `src/farmbench/engine/verification.ts` — work-resource grading via `lastMachineId`/`lastOperatorId`, state-derived calibration helper, field-scoped bin-probe readings, latest-PASS resolution for `openIssue`/`yearMissingRecords`, `auditReadiness` flags, and a `penaltyCharged` marker for once-per-year downstream charges.
- `src/farmbench/engine/chain-audit.ts` — current-year operations-log entries for a duty's tools count as state-backed evidence.
- `src/farmbench/engine/scheduler/work-orders.ts` — completion retains `lastOperatorId`.
- `src/farmbench/tools/registry/scheduler.ts` — non-consuming verification, `workOrderId`-bound evidence, standalone audits without a prior order, valid `stand_count` replant data, machine-resolved `calibration_check`, once-per-year penalty guard, cleaned schema/description.
- `src/farmbench/tools/registry/records.ts` — published gate thresholds and ready verdict in `get_verification_status`; `unmetPrerequisites` derived from `auditReadiness`.
- `lat.md/compliance-trade.md` — documents all eight check kinds and the standalone distinction.

Targeted regression suite: `tests/unit/entity-readiness/contractors-field-verification-inspector.test.ts` (39 tests, all pass), plus `tests/scheduler-capacity.test.ts` (6 pass) and `tests/unit/engine/chain-audit-reachability.test.ts` (11 pass).
