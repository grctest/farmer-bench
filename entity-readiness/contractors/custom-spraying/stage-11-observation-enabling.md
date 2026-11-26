# Stage 11 — Observation and the next enabling tool

**Stage verdict: Partially functional.** Quotes, booked share and next-week hints are available through `get_machinery_status`/`get_contractor_market`, and the immediate-use rejection names `spray_field`. The compact observation omits most contractor decision data and no alert is emitted for contractor refusal codes or for the booked window's next action.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| 8-week quotes, booked share, remaining crew-days, next week visible | `machinery.ts:206-233` (`get_machinery_status`), `:856-868` (`get_contractor_market`); quote fields `contractor-capacity.ts:212-221` | source-verified |
| Booked week/field, locked cost visible via tool result | `machinery.ts:1166-1189` returns `weekIndex`, `fieldId`, `lockedCostCents`, `crewDays` | source-verified |
| `allowExternalLabor` in observation | `observe.ts:1749` | source-verified |
| Enabling tool named on immediate-use rejection | `machinery.ts:975-991` `enablingTool:'spray_field'` | source-verified |
| Observation discloses quotes/booked share/field/enabling-applied | **No**: `observe.ts:1503-1513` contractor view has only `bookings{id,dueDay,dueYearIndex,amountCents}` + `npcContractorCapacityPct`; `observe-views.ts:2372-2384` | source-verified |
| Alert on `ENABLING_TOOL_REQUIRED` / `CONTRACTOR_UNAVAILABLE` names gate closed | **No**: `observe-alerts.ts:1550-1556` `NOTICE_TOOL_BY_CODE` maps neither code; no notice writer in `machinery.ts` for these paths | source-verified |
| Settling notices are observable | `CONTRACTOR_BOOKING_SETTLED/DEFERRED/EXPIRED` written at `coop-system.ts:417-511`, surfaced via `buildObservation` notices | source-verified |
| Opportunity advertises hire | `profit-opportunities.ts:296-301` `custom_capacity` → `hire_contractor`, requires 'cash and an available contractor week' | source-verified |

## Full trace

**Public tool/action + exact schema.** `get_machinery_status` and `get_contractor_market` (both phase `*`, read-only, schema fallback) are the quote surfaces; `get_observation` builds the compact view. `hire_contractor` immediate rejection returns `data.enablingTool` (CS-03 means a conformant provider may not reach this branch with a service name).

**Registration/availability predicate.** Read tools always available; observation built every round by provider loop (`tools.md`), `buildObservation` (`observe.ts`).

**Handler.** `machinery.ts:190-303`, `:851-882`, `:974-993`; `observe.ts` projection; `observe-views.ts:2372-2384`.

**Engine mutation.** All observation paths are read-only. Rejection paths return unchanged state.

**Scheduler/Night caller.** Night settlement appends notices (`coop-system.ts:417-511`); observation reads `state.notices` with cap and severity ordering (`observe.ts:1756-1758`).

**Persisted state + invariants.** No mutation. Notice ids for settlement are deterministic per booking id (`coop-system.ts:417,437,467`).

**Observation/alert.** Gap CS-07: no `contractor` quote view and no notice-code enabling tool for the two contractor refusal codes. The tool-result `enablingTool` is the only disclosure of the next action, and it does not name the gate that closed (label/PHI/pollinator).

**Ledger/NAV settlement.** Observation includes `finance.navCents` (`observe.ts:1763+`), so the locked cost's effect is visible only after settlement, not at booking.

**Findings:** CS-07 (Medium), CS-03 (High), CS-01 (Critical).
