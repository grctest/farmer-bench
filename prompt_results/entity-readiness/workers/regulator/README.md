# Regulator counterparty entity readiness audit (`COUNTERPARTY.regulator`)

Source-verified audit of the **current** codebase. Audit persona: an AI agent playing one
365-day season on the standard ruleset from the default home-place opening, interacting
with the regulator as a **reputation/relationship counterparty** (not a persona with a home life).

- Seed: `farmbench-audit-regulator-01` (declared audit persona, not a runtime probe)
- Ruleset: `standard`
- Opening scenario: default home-place farm (as built by `src/farmbench/engine/scenario.ts#buildStartingState`)
- Horizon: 365 days / 1,460 ticks / 4 phases per day

No fixed-seed dispatcher probe was authorized, so **runtime behavior was not re-probed**.
No `bun test`, check chain, or live model provider was invoked. Committed schemas and any
prior report are treated as dated leads only.

## Verdict

| Axis | Result |
|---|---|
| Overall (technical) | **Partially functional** |
| Technical support | Core loop is live: `regulator` key is persisted at opening, compliance breaches write keyed reputation hits, and the persisted score is read by every priced buyer outlet through `regulatorComplianceFactor`. Recovery/observation guidance and one dedup seam are defective. |
| Economic | Violation hits reduce cash (fines) and depress priced buyer terms, but the standing→price channel is bounded to ±1.25% (`REGULATOR_COMPLIANCE_WEIGHT = 0.25` × ±5% price band). Entity-level profitability is **not established**; no runtime or fixed-seed lending run was performed. |

Overall: **Partially functional**.

## Evidence classes used

- **source-verified** — derived by reading current source symbols and their live callers.
- **committed-artifact** — generated JSON/schemas committed in-tree; dated evidence, not proof of today's runtime.
- **runtime-probed** — none in this audit (no dispatcher probe authorized).
- **historical** — prior report/finding text in the target folder, used only as a lead.

## Documents — one per section-3 gate (7 gate documents)

| # | Gate | Document | Result |
|---|---|---|---|
| 1 | Exposed | [01-exposed.md](01-exposed.md) | Pass |
| 2 | Reachable | [02-reachable.md](02-reachable.md) | Pass |
| 3 | Executed | [03-executed.md](03-executed.md) | Pass with defect (REG-04) |
| 4 | Effective | [04-effective.md](04-effective.md) | Pass with defect (REG-06) |
| 5 | Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | **Fail** (REG-01, REG-02, REG-05) |
| 6 | Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Pass with defect (REG-03) |
| 7 | Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Not verifiable at runtime; source-supported |

## Coverage of the eight section-3 stakeholder stages

| Stakeholder stage | Covered in |
|---|---|
| 1 Identity and catalog | 01-exposed.md |
| 2 Discovery and interaction | 02-reachable.md |
| 3 Standing and effect | 04-effective.md |
| 4 Spatial and setback interaction | 04-effective.md (REG-08) |
| 5 Reputation consequences | 04-effective.md, 06-settled-durable.md |
| 6 Observation and alerts | 05-observable-recoverable.md |
| 7 Failure modes and recovery | 05-observable-recoverable.md |
| 8 Profit, invariants, repeatability | 07-repeatable-economical.md |

## Findings by severity

| ID | Severity | Short title |
|---|---|---|
| REG-01 | High | Open-violation next-enabling-tool hint is wrong/read-only; no agent path clears an inspection |
| REG-02 | High | Regulator standing is a one-way ratchet — no positive/recovery write exists |
| REG-04 | High | `file_report` unknown `report_type` returns `OK` with no mutation; penalty branch is dead |
| REG-03 | Medium | `adjustReputation` drops `violationMarks`, weakening the keyed dedup backstop |
| REG-05 | Medium | Standing view `filings` count under-reports named-requirement filings |
| REG-07 | Medium | Water-setback/drift escalation does not reach the regulator violation seam |
| REG-06 | Low | No named regulator catalog contact — abstract reputation key only |
| REG-08 | Low | `ComplianceViolation.kind` type union omits four live `ViolationKind` values |

See [findings-and-fixes.md](findings-and-fixes.md) for exact fixes and positive/negative
regression scenarios, and [verification.md](verification.md) for the symbol-resolution log
and the "Resolved since prior audit" section.
