# Stage 4 — Compliance and deadlines

_Evidence as of 2026-12-29. Seed `waste-duty-audit-2026`, ruleset `standard`, standard opening, horizon 365 days. Source-only; no runtime probe._

## Verdict

**Partially functional.** The three published deadlines (`WASTE_COLLECTION_INTERVAL_DAYS = 7`, `DEAD_STOCK_DEADLINE_MIN_HOURS = 24` / `_MAX_HOURS = 72`, `NOTICE_TO_COMPLY_DAYS = 14`) resolve to real constants and two are wired to live code. However the notice-to-comply deadline has **no producer** — `NOTICE_TO_COMPLY` is only read, never created — so that 14-day deadline and its daily fine are unreachable for an agent. Missed-collection deadlines surface as a single notice with an enabling tool and a sampled duty charge, not as a direct fine; dead-stock overdue charges are sampled.

## Evidence matrix

| Gate | Status | Evidence (class) |
|---|---|---|
| `WASTE_COLLECTION_INTERVAL_DAYS = 7` | Pass | `engine/waste-system.ts:39`; used by `advanceWasteNightTick` (`:500-505`) and `get_waste_status` — source-verified |
| Collection due computed on absolute run-day axis (year rollover) | Pass | `wasteDayOrdinal` (`:127-145`), `collectionMissed` (`:163-172`) — source-verified |
| Missed collection emits a specific, dated notice with enabling tool | Pass | `COLLECTION_MISSED`, `day`/`yearIndex`/`phase`, `enablingTool: 'collect_waste'`, stamped once per due ordinal (`:515-545`) — source-verified |
| Missed collection produces a fine | Partial | Only if the 3-of-11 inspection sample includes `container_return` in `automation.ts:486-541`; not a direct fine — source-verified |
| `DEAD_STOCK_DEADLINE_MIN_HOURS = 24` / `_MAX_HOURS = 72` | Pass | `engine/waste-system.ts:70,72`; `deadStockDeadlineHours(severity)` spans 24–72 (`:379-390`) — source-verified |
| Dead stock overdue detected | Pass | `advanceWasteNightTick` checks `herd.movements` deaths vs `herd.care.recentTasks` disposals (`:688-708`); `DEAD_STOCK_OVERDUE` notice lives in `predation.ts:1030-1064` — source-verified |
| `NOTICE_TO_COMPLY_DAYS = 14` constant | Pass | `engine/waste-system.ts:45`; `noticeToComplyDeadline`/`Passed` (`:416-428`) — source-verified |
| A live `NOTICE_TO_COMPLY` notice is produced | **Fail** | No `code: 'NOTICE_TO_COMPLY'` producer anywhere in `src/`; only the reader in `advanceWasteNightTick:622-673` and manual notices in tests — **WD-02** (source-verified) |
| Overdue-notice daily fine | Pass (code) / unreachable | `NOTICE_TO_COMPLY_DAILY_FINE_CENTS = 500` posted per overdue day when a notice exists (`:627-672`) — unreachable without a producer — source-verified |
| Penalty is non-destructive and recoverable | Pass | Ledger postings never mutate inventory/soil; `collect_waste`/`contain_spill` clear the state; `payOrAccrue` books any unpaid remainder to `accounts_payable` — source-verified |
| Enabling tool resolves to a real registered tool | Pass | `COLLECTION_MISSED → collect_waste`, `SPILL_PENALTY → contain_spill`, `NOTICE_FINE → get_waste_status`, `WASTE_INSPECTION → get_waste_status` (`engine/observe-alerts.ts:5680-5683`) — source-verified |

## Complete trace

- **Public tool / action and exact schema:** `get_waste_status` (read; `collectionDay` optional 1..365) and `get_spill_status` (read); `collect_waste` (`M/A/E`, `collected` boolean, optional `duty`).
- **Registration and availability predicate:** `operationsToolEntries`, orders 40/41/57/58/59, no availability gate.
- **Handler:** `operationsToolEntries` (collect/spill handlers) and the Night writers below.
- **Engine mutation:** `advanceWasteNightTick` (`engine/waste-system.ts:487-812`) emits `COLLECTION_MISSED`, `SPILL_PENALTY`, `COMMUNITY_COMPLAINT`, `NOTICE_FINE`, `WASTE_INSPECTION`, `UNSAFE_FORAGE_REFUSED` notices and posts ledger entries; `automation.ts#advanceWasteInspectionNight` (`:470-560`) adds a `WASTE_INSPECTION` charge/notice.
- **Scheduler / Night caller:** `advanceWasteNightTick` ← `finance/lending-night.ts:237` (`covenantsNight`) ← `finance-system.ts:190`; `advanceWasteInspectionNight` ← `automation.ts:576` ← `scheduler/index.ts:2326`.
- **Persisted state and invariants:** `extendedSystems.waste` (collection day/year and spill records), `programsState.applications` (idempotency markers) and `programsState.funds` (cumulative posted liability); `assertWasteState` requires `lastCollectionDay ∈ 1..365`, year ≤ current clock, valid clocks on spill records (`state/invariants-waste.ts:7-75`).
- **Observation / alert:** notices are in `buildObservation.notices` with the enabling tool (`engine/observe.ts:5594`, `:6045`); `get_waste_status.nightSweep` discloses the derived due day and `collect_waste`.
- **Ledger / NAV settlement:** `chargeWasteDuty` (`utilities`/`cash`), spill penalty and notice fine (`fines`/`cash`); cash is always recomputed from the ledger (`accountBalanceCents`).
- **Exact source symbols:** `WASTE_COLLECTION_INTERVAL_DAYS`, `DEAD_STOCK_DEADLINE_MIN_HOURS`, `DEAD_STOCK_DEADLINE_MAX_HOURS`, `NOTICE_TO_COMPLY_DAYS`, `NOTICE_TO_COMPLY_DAILY_FINE_CENTS`, `noticeToComplyDeadline`, `noticeToComplyPassed`, `noticeFineCents`, `deadStockDeadlineHours`, `advanceWasteNightTick`.
- **Evidence class:** source-verified.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: partially verified
