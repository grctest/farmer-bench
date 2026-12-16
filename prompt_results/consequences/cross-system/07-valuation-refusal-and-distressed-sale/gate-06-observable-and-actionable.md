# Gate 6 - Observable and actionable

**Verdict: PASS**

- Evidence class: source-verified.
- Observation: `src/farmbench/engine/observe.ts#buildObservation`; alerts `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines`.
- Refusal codes surface as domain refusals, not harness aborts: `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`, `#canonicalToolCode`.
- Enabling tools resolve against the registry: `src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool`.
- Food-safety status read: `get_food_safety_status` is registered in `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` (committed-artifact, `lat.md/tool-catalog.md`).
- Residual: the buyer-default appeal tool exists while the default itself cannot occur (F-07-01).
