# Stage 2 — Discovery and interaction

## Claim under audit

Can the agent discover the processor and initiate a processor sale through a public tool?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/markets.ts#send_to_processing` | source-verified | registered sale tool with admission gates |
| `markets.ts:1300-1303` | source-verified | reads persisted processor standing for pricing |
| `observe-views.ts:754-763` | source-verified | processor appears in counterparty slice with enablingTool |
| `markets.ts:1389-1407` | source-verified | removes herd, books dated receivable |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `send_to_processing {herdId,species,...}` | single registry entry | validated sale | n/a | reputation + livestock | rejection codes | receivable | `markets.ts:1240-1449` | source-verified |
| Reachable | admission + delivery acceptance | weight/welfare/slot gates | accept or `DELIVERY_REJECTED` | n/a | no partial mutation | reasons listed | no revenue on reject | `markets.ts:1321-1370` | source-verified |

## Verdict

**Fully functional.** Discovery and interaction are live with specific rejection paths. Runtime not re-probed.

## Regression scenarios

Positive: a conforming herd sells and books a dated receivable. Negative: a below-floor welfare/transport load returns `DELIVERY_REJECTED` with no mutation.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `VALUE_ADDED_PENDING_EXPIRY_DAYS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
