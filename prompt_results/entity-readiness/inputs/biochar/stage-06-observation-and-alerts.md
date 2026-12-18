# Stage 6 — Observation and alerts (biochar)

Result: **partially functional** (B-9; B-1 interaction). Claims **source-verified**.

## Complete trace

| Item | Source evidence | Class |
|------|-----------------|-------|
| Public tool/action | `get_amendment_status` (read-only, phase `*`, domain `field_work`), `get_observation` via `src/farmbench/tools/registry/observe.ts#buildObservation` | source-verified |
| Schema | generated fallback `get_amendment_status` (null in fallback → permissive/generic path); declared unmodelled groups `fromDay`, `toDay`, `limit`, `yearIndex`, `zoneId` echoed in `ignoredArgs` | source-verified |
| Registration | single entry in `soilAmendmentToolEntries`, admitted by `#isAgentAdmitted` | source-verified |
| Handler | `soil-amendments.ts` lines 92–115: finds field, returns `records` verbatim + `uptakeFactor`/`waterFactor`/`nitrogenCreditKgHa` + `ignoredArgs` | source-verified |
| Alert authority | `src/farmbench/engine/soil-amendments.ts#amendmentAlerts` (388–431) — expiry within `AMENDMENT_EXPIRY_ALERT_DAYS = 30`, over-applied stack, each with `enablingTool: 'apply_soil_amendment'` | source-verified |
| Observation join | `src/farmbench/engine/observe-views.ts:5079` spreads `soilAmendmentAlerts(state)` into the joined alert list; `noticeEnablingTool` resolves enabling tools | source-verified |
| Observation drawer | `src/farmbench/engine/observe-alerts.ts` ~3657–3714 `amendmentProfile` row: per-record `durationDays`, `elapsedDays`, `remainingDays`, `active`, profile `costCentsPerAcre`/`uptakeFactor`/`waterHoldingUplift`/`persistenceDays`, caps and penalty, `profiles` list | source-verified |
| Persisted state | read directly from `field.amendments`; no notices posted by the status tool | source-verified |
| Ledger/NAV | n/a (read-only) | — |

## Disclosure check

- Inventory: **not in `get_amendment_status`**; available on the generic input/inventory
  board. Partial disclosure only.
- Rate: **yes** — `costCentsPerAcre: 9800` in the profile drawer (B-4 duplication caveat).
- Window/expiry: expiry **yes** (`remainingDays`, expiry alert with enabling tool);
  the **out-of-window stage set is not disclosed anywhere** — `AMENDMENT_OUT_OF_WINDOW_STAGES`
  has no tool/observation consumer (B-9).
- Next enabling tool: **yes** on alerts (`apply_soil_amendment`).
- Hidden state: `untilDay` is capped at 730 but the drawer correctly uses
  `durationDays` for remaining days; no stale-end-date confusion. ✔

## Evidence matrix (E/R/X/F/O/S/P)

| Gate | Status | Note |
|------|--------|------|
| E Exposed | pass | status tool and observation drawer registered |
| R Reachable | pass | phase `*`; no prerequisite |
| X Executed | pass | read-only handler returns persisted records |
| F Effective | pass | published factors equal consumer factors |
| O Observable | partial | expiry/rate/enabling tool disclosed; window hidden (B-9); inventory only via generic board |
| S Settled | pass | read-only, no posting |
| P Repeatable | pass | same state → same observation |

## Findings

B-9 (Low); B-1 affects the out-of-window rejection feedback —
see [findings-and-fixes.md](findings-and-fixes.md).
