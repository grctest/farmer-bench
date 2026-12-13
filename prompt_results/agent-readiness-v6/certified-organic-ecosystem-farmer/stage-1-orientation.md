# Stage 1 - Orientation

Can the agent see transition days, unreachable-this-run flags, record gaps, credit
status, stacking conflicts, deadlines and enabling tools?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - certifications | `get_certifications` registered once (`src/farmbench/tools/registry/certification.ts`) | source-verified | pass |
| Exposed - records | `get_records_status` registered once (`operations-log` registry group) | source-verified | pass |
| Exposed - credits | `get_ecosystem_markets` registered once (`advanced-systems.ts#advancedSystemsToolEntries`) | source-verified | pass |
| Exposed - obligations | `get_upcoming_obligations` registered once | source-verified | pass |
| Exposed - observation | `get_observation` (`src/farmbench/engine/observe.ts#buildObservation`) | source-verified | pass |
| Exposed - profit levers | `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts`) | source-verified | pass |
| Reachable | read-only `get_` tools; no opening-state prerequisite | source-verified | pass |
| Executed - certification readout | `get_certifications` reports per definition: `premiumCarryoverOnly`/`reachableThisRun`/`unreachableThisRun` from `certificationUnreachableThisRun`, plus `daysRemaining` from `certificationDaysRemaining` (`certification.ts:400-460`) | source-verified | pass |
| Executed - records readout | `get_records_status` publishes `recordsDue` and `operationsLogCoverage` from persisted work orders/log entries (`operations-log.ts:287,292`) | source-verified | pass |
| Executed - ecosystems readout | `get_ecosystem_markets` publishes enrollment/credit/NAV and pending clawback per record (`advanced-systems.ts:303`, `ecosystem-markets.ts:773,844`) | source-verified | pass |
| Effective - deadlines | obligations derive from application days, FSA election/payment days (`fsaElectionDayFor`), and market record expiry (`expireEcosystemRecordsForState`) | source-verified | pass |
| Observable / recoverable | each readout names the next tool where a rejection is possible (`apply_certification`, `file_log_entry`, `verify_ecosystem_credits`) | source-verified | pass |
| Settled / durable | read-only | source-verified | pass |

## Trace

- Public tools: `get_certifications`, `get_records_status`, `get_ecosystem_markets`,
  `get_upcoming_obligations`, `get_observation`, `get_profit_levers`.
- Registration: `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`), filtered by
  `availableToolsForState`.
- Handler: certification readout (`certification.ts`), operations-log readout
  (`operations-log.ts`), ecosystem readout (`advanced-systems.ts`).
- Persisted state: `extendedSystems.certifications`, `extendedSystems.operationsLog`,
  `ecosystemMarkets.records`, `programsState`.
- Observation: structured snapshot fields and compliance/record alerts.

## Gaps

- No enterprise margin for the certification/credit portfolio; the agent sees fees,
  premiums and payments only through scattered readouts (see stage 7).
