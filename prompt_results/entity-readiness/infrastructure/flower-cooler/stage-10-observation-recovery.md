# Stage 10 — Observation and recovery

Verdict: **Not functional**. Observation cannot report load, temperature, RH, nights held, spoilage risk or condition, and there are no flower-specific rejection codes or retry paths.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No cooler status tool |
| Reachable | Fail | No cooler state to observe |
| Executed | Fail | No status handler |
| Effective | Fail | No observed state drives action |
| Observable and recoverable | Fail | No load/setpoint/spoilage readout or enabling tool |
| Settled and durable | Fail | No observation of settlement |
| Repeatable and economical | Fail | No retry path |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Observation builder is live | `src/farmbench/engine/observe.ts#buildObservation:2280` | Status/observability tools documented; no cooler view | source-verified |
| Notice enabling tools are live | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | Maps known codes to tools; no flower code | source-verified |
| Result codes are central | `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | No `COOLER_FULL`/`COOLER_FAILED` code | source-verified |
| Design intent requires recovery | `lat.md/tools.md:24`, `lat.md/tool-domains.md:29` | Observations and codes documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Generic `get_*_status` tools; no cooler status.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no cooler predicate.
3. **Handler.** No cooler status handler.
4. **Engine mutation.** None.
5. **Scheduler / Night caller.** No cooler Night alert.
6. **Persisted state + invariants.** No cooler seam.
7. **Observation / alert.** `buildObservation:2280` has no cooler block.
8. **Ledger / NAV settlement.** No settlement to observe.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCOOL-04 and FCOOL-08 (High). Fix: add a cooler observation block and specific, non-destructive codes with enabling tools; verify a retry after repairing or freeing capacity loses no bunches. See `findings-and-fixes.md`.
