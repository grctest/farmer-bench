# Stage 6: Action

Can the agent act on a newly surfaced opportunity through a real tool and settle it?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| every advertised tool is registered | Pass | `validateRegisteredToolReference` `profit-opportunities.ts:946-947`, `observe.ts:3215-3216` |
| `enablingTool` present per row | Pass | `observe.ts:3223` |
| handler settles state | Partial | per-tool handlers exist in `src/farmbench/tools/registry`; not traced for all 40+ levers |
| 365-day action loop | Not re-probed | runtime |

## Stage trace

- Tool/schema: `OpportunityObservation` `{id,tool,label,requires,enablingTool}`.
- Handler: the named registry tool.
- Engine mutation: tool-specific.
- Scheduler/Night caller: tool-specific.
- Observation/alert: the row tells the agent `tool`, `label`, `requires`.
- Ledger/NAV: tool-specific.

**Stage verdict: partially functional.** Discovery and tool validation are verified; settlement for every lever was not traced.

