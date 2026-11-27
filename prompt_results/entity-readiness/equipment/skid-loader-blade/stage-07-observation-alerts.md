# Stage 7 — Observation and alerts (`skid_loader_blade`)

**Stage verdict:** Fully functional for disclosed machine state and enabling tools; the cold-start readout is neutral for this entity (SLBLADE-006). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `get_machinery_status` discloses condition/hours/attachment/service/fuel/resale | `tools/registry/machinery.ts:717-829` | source-verified | Observable | Pass |
| Catalog view lists this attachment next to loader | `tools/registry/machinery.ts:702-716` | source-verified | Observable | Pass |
| `buildObservation` machinery readiness | `engine/observe.ts:1830-1852`, `:156-174` | source-verified | Observable | Pass |
| Alerts name enabling tools | `engine/observe-alerts.ts:1037-1080`, `:1989` (`NOTICE_TOOL_BY_CODE`) | source-verified | Recoverable | Pass |
| Cold-start risk disclosed | `tools/registry/machinery.ts:774-780` (`coldStartRiskPct: null` when no tank) | source-verified | Observable | Fail — SLBLADE-006 |

## Full trace

- **Public tool / schema:** `get_machinery_status` (phase `'*'`, generated closed schema), `get_observation`, `get_upkeep`, `get_safety_status`.
- **Availability:** status read available in every phase; no prerequisite domain.
- **Handler / engine:** `buildObservation` reads live `state.machinery.machines` and derives `grounded`, `available`, `layUpStructureId`, `coldStartRiskPct`, `mudWorkHours`; `observe-alerts` uses `validateRegisteredToolReference` so every enabling tool is live.
- **Scheduler/Night:** observation rebuilt per dispatcher round (`runner/dispatcher.ts`); notices capped severity-first in `providers/prompt.ts#buildDayPrompt`.
- **State / invariants:** read-only; no mutation.
- **Ledger / NAV:** `conditionAtResaleCents`, `saleQuoteCents`, `fullConditionValueCents` disclosed.
- **Recovery:** rejection codes `UNKNOWN_MACHINE`, `MACHINE_IN_USE`, `SALE_REQUIRES_LIEN_RELEASE`, `SERVICE_NOT_DUE` carry `enablingTool`; paused work orders name `repair_machine` + `activate_work_order`.

## Finding references

- SLBLADE-006 (Medium).
