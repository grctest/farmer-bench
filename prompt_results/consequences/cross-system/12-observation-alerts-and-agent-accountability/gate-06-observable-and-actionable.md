# Gate 6 - Observable and actionable

**Verdict: PASS**

- Evidence class: source-verified.
- Cause, severity, ids, deadline and enabling action are present in the alert contract: `AlertObservation` carries `id`, `kind`, `severity` ('low'|'medium'|'high' at `src/farmbench/engine/observe-alerts.ts:4538`), `message`, optional `enablingTool`, `deadlineDay`, `data` and `requires`.
- Enabling tools are integrity-checked: `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict` returns `UNKNOWN_TOOL`/`EMPTY_REFERENCE`; `#assertRegisteredToolsInstalled` fails closed at install; aliases resolve via `src/farmbench/engine/enabling-tool-aliases.ts#resolveEnablingTool`.
- The warning precedes irreversible loss in the sampled paths (withdrawal, quarantine, hold, deadlines are emitted while the gate can still be cleared).
- `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts` promotes only critical zone/pen alerts and active withdrawals for sleep wake-up, so a medium alert never pretends to be critical.
