# Stage 11: Failure modes and recovery

**Stage verdict: Fully functional** — evidence class **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all named recovery tools registered exactly once |
| Reachable | PASS | rejections are handler-level and return unchanged state |
| Executed | PASS | codes are specific and echoed through dispatcher/tool-codes taxonomy |
| Effective | PASS | retries act on persisted seams; no partial writes on refusal |
| Observable and recoverable | PARTIAL | most codes name an enabling tool; `hire_contractor` irrigation fallback absent (PV-02) |
| Settled and durable | PASS | no cash/NAV mint on refusals; once-keys on repairs/leaks |
| Repeatable and economical | NOT VERIFIED | no fixed-seed guard-path probe executed |

## Complete trace

- **Public tool/action and schema.** `buy_machine`, `lease_machine`, `irrigate_field`, `configure_machine`, `winterise_irrigation`, `lay_up_machine`, `repair_machine`, `refuel`, `repair_burst_pipe`, `release_lien`/`pay_off_lien`.
- **Registration/availability.** Each once; `release_lien`/`pay_off_lien` are finance-credit aliases; `repair_burst_pipe` in infrastructure; recovery tools phase M/A/E.
- **Handler/engine mutation.** Each rejection returns `{state, code, data}` with the original state object (no mutation). Examples: `USED_UNAVAILABLE`, `LEASE_UNAVAILABLE`, `TIER_NOT_QUALIFIED` (buy/lease), `SOIL_SATURATED`, `BELOW_WILTING_POINT`, `NO_WATER_RIGHT`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE` (`irrigate_field`), `WRONG_FIELD`, `UNKNOWN_FIELD`/`VALIDATION_ERROR` (`configure_machine`), `NO_COVERED_STORAGE`/`SHED_FAILED` (`lay_up_machine`), `POWER_UNIT_REQUIRED`/`TANK_FULL`/`TANK_CAPACITY`/`INSUFFICIENT_FUNDS` (`refuel`), `SALE_REQUIRES_LIEN_RELEASE` (`sell_machine`), `MACHINE_IN_USE`, `ALREADY_LAID_UP`.
- **Scheduler/Night caller.** Breakdown/grounding/frozen/dry pauses are generated in the Night machinery pass and surfaced as notices/alerts; repair completion at Night resumes `repairResumeWorkOrderIds`.
- **Persisted state/invariants.** Refusals write no machine, water event, cash or ledger line; `assertStateInvariants` runs on post-invoke state so a rejected call cannot corrupt field water or conditions.
- **Observation/alert.** `observe-alerts.ts#noticeEnablingTool`/`resolveEnablingTool` normalises hints; `WATER_REJECTION_SENTENCES`, `PIPE_BURST_ACTIVE→repair_burst_pipe`, `SERVICE_DUE→schedule_maintenance`, `MACHINE_GROUNDED→repair_machine`, `FUEL_RESERVE_LOW→refuel`, winterisation alert→`winterise_irrigation`.
- **Ledger/NAV settlement.** No posting on a refusal; repair/lay-up/burst postings are once-keyed so retries cannot double-charge.

## Enumerated failure modes and next tool

| Failure | Rejection code | Non-destructive | Actionable next tool |
|---|---|---|---|
| Breakdown | `outOfService` + `paused_operator: machine breakdown` | yes | `repair_machine` / `schedule_maintenance` |
| Depleted fuel buffer | `FUEL_RESERVE_LOW` + dry pause | yes | `refuel` |
| Saturated field | `SOIL_SATURATED` | yes | wait/drain; no water or yield minted |
| Frozen pipes from missed winterisation | `PIPE_BURST_ACTIVE` | yes | `repair_burst_pipe` then `winterise_irrigation` |
| Over-application | clamped depth + `wastedWaterMm` / `IRRIGATION_CAPACITY_CLAMPED` | yes | reduce `mm` / recalibrate |
| Wrong-field binding | `WRONG_FIELD` | yes | `configure_machine` |
| Cold-start refusal | `coldStartRiskPct=25` with summer diesel | yes | `refuel {grade:'winter'}` / lay up |
| Missing parts | `partsStatus:'ordered'` + `repairPartsDelayDays` | yes | `orderParts` / `manage_shop` |
| Used acquisition | `USED_UNAVAILABLE` | yes | new order with 28-day lead (or `TIER_NOT_QUALIFIED` first — PV-04) |
| Lease acquisition | `LEASE_UNAVAILABLE` | yes | new order (or tier gate first — PV-04) |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | yes | `pay_off_lien`/`release_lien` (PV-06 hint drift) |
| Pivot out of service — contractor fallback | **none** | n/a | **missing** (PV-02) |

## Entity-specific checks

- A rejected irrigation rolls back: `applyIrrigateCompletion` returns the original state on a burst gate (only a notice) and on a missing right (`failIrrigationOrder`); no `IrrigationEventState`, soil water or energy is written, so no yield can be minted.
- `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE` are specific registered codes; no zero-price fallback exists.
- No crash path identified by static reading: guard helper inputs are bounded/thrown as typed errors and caught by `classifyToolError` at the dispatcher boundary.

## Findings

- PV-02 (High), PV-04 (Medium), PV-06 (Low) — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
