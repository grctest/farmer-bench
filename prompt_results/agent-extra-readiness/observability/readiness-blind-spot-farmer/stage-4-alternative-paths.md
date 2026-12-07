# Stage 4: Alternative paths

When a capability is blocked, does readiness name a usable alternative tool rather than a dead end?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| alternative field declared | Yes | `observe.ts:1367` (herd), `1242` (crew), `2447` (owner) | source-verified |
| alternative field populated | **No** | grep finds only declarations | source-verified |
| blocked capability populated | **No** | `observe.ts:1366`; no assignment | source-verified |
| phase-aware enabling tool | **No** | `husbandry_task` is `phase: 'M/A/E'` (`animal-care.ts:347`) but readiness emits it at every phase (`observe-views.ts:3184`) | source-verified |
| water-outage alternative surfaced | **No** | handler returns `manage_water_ops` (`animal-care.ts:384-394`), readiness does not | source-verified |

## Stage trace

- Tool/schema: `readiness.herdCare[*].enablingTool`, `blockedCapabilities`, `alternatives`.
- Handler: readiness mapping.
- Observation/alert: at night the named tool is not available, and a water outage's real alternative is only discovered after the agent calls the tool and gets `WATER_EMPTY`.
- Ledger/NAV: n/a.

**Stage verdict: not functional.** No alternative is ever exposed.

