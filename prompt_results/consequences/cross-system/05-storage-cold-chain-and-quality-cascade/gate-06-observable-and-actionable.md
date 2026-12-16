# Gate 6 - Observable and actionable

**Verdict: PASS**

- Evidence class: source-verified.
- Storage/postharvest alerts: `src/farmbench/engine/observe-alerts.ts#postharvestAlerts`, `#noticeEnablingTool`, `#namedDeadlines`.
- Observation: `src/farmbench/engine/observe.ts#buildObservation`; storage status includes grain temperature with a `provisional_assumption` label when unrecorded (`src/farmbench/tools/registry/observability.ts#PROVISIONAL_WARM_GRAIN_TEMP_C`, committed-artifact).
- Enabling tools resolve against the registry (`src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference`).
- Cold chain: tank dump notice (`src/farmbench/engine/dairy-operations.ts#tankDumpNotice`); flower cooler gates return `COOLING_REQUIRED`/`COOLER_FULL` with recommended tools; storage pest alerts name the bait tool (`src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate`).
- Warning precedes refusal: alerts derive from the same lot state the outlet reads.
