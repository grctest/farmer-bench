# Stage 2 — Invest in information (precision agronomy)

**Stage verdict:** Partially functional.

**Scope:** `buy_sensor`, `get_sensors`/`list_sensors`, `subscribe`, `get_subscriptions`, `manage_consultation request/status`, `manage_mail receive/list/open/flag/route`; catalog ids, field assignment, cash/owner hours, expiry, latency, noise reduction, duplicate aliases and dated freshness.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (255), `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (44), `src/farmbench/tools/registry/letters.ts` | source-verified | Info tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Catalog-derived ids. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Cash/hour gate. |
| Handler | `src/farmbench/tools/registry/info-economy.ts:277,430` | source-verified | Sensor/subscription catalogs. |
| Engine mutation | `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (161), `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` (151) | source-verified | Noise reduction live. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Information aging. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Record bounds. |
| Observation | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | source-verified | Alerts name tools. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Sensor/automation NAV buckets. |

## Positive path

Purchased sensors/subscriptions reduce observation noise through live multipliers, expire by date, and mail/consultation routing invokes real tools; costs post and NAV carries sensor capital.

## Negative / guard path

Consultation alerts without named enabling tools are source-verified as a residual; no runtime claim is made about latency or freshness enforcement in a full season.

## Findings

- PRC-02 (Medium): enabling-tool validation is unwired — [findings-and-fixes.md](findings-and-fixes.md).
