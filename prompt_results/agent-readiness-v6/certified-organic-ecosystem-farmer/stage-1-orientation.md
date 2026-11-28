# Stage 1 — Orientation (certified + ecosystem services)

**Verdict:** Fully functional. The agent can see certifications, record gaps, credit status, deadlines/obligations and profit levers through public reads.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Certification status | `src/farmbench/tools/registry/certification.ts#certificationToolEntries` (`get_certifications`) | source-verified | pass |
| Record gaps | `src/farmbench/tools/registry/records.ts#recordsToolEntries:55` (`get_records_status`) | source-verified | pass |
| Credit status/markets | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (`get_ecosystem_markets`) | source-verified | pass |
| Obligations/deadlines | `src/farmbench/tools/registry/observability.ts` (`get_upcoming_obligations`) | source-verified | pass |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2377` | source-verified | pass |
| Profit levers | `src/farmbench/tools/registry/profit-levers.ts#profitLeverToolEntries:20` | source-verified | pass |

## Complete trace

- **Exposed:** one registry entry per read; provider-visible; no shadow found.
- **Reachable:** no enabling capital; open in all phases relevant to planning.
- **Executed:** read handlers project persisted seams (`certification`, `operationsLog`, `ecosystemMarkets`, obligations).
- **Effective:** `unreachableThisRun` and record coverage are derived from current catalog/clock, so the agent sees the premium horizon (F09-01 is visible here, not hidden).
- **Observable/recoverable:** notices name enabling tools via `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool:2318`; rejection codes stable via `tool-codes.ts#canonicalToolCode:897`.
- **Settled/durable:** read-only.
- **Repeatable/economical:** idempotent reads through the horizon.
- No open finding in this stage.
