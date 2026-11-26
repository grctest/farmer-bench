# Stage 11 — Observation and the next enabling tool

Stage 11 asks whether `buildObservation` and `runTick` disclose the 8-week quotes, booked share, remaining crew-days, booked week/field, locked cost, stand maturity and external-labour permission, and whether alerts name the exact gate that closed and the next enabling tool. Verdict: **partially functional** — the dedicated read tools publish quotes and the observation publishes bookings, score and labour permission, but the observation's contractor view omits quote/capacity/maturity detail and the non-mature case names no enabling tool (CCH-09, CCH-04, CCH-11). No runtime probe was run.

## Gate assessment

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `get_machinery_status`, `get_contractor_market`, `get_competitors` are provider-visible reads |
| Reachable | Pass | Phase `*`; no hidden state prerequisites |
| Executed | Pass | Observation builder runs as a reporting pass each tick |
| Effective | Partial | Quotes visible via tools; not folded into `buildObservation` |
| Observable + recoverable | Fail | Non-mature and no-harvest outcomes lack an enabling tool/alert |
| Settled + durable | N/A at this stage | Covered in stage 9 |
| Repeatable + economical | Partial | Agent must select the right read tool to avoid stale assumptions |

## Evidence matrix

| # | Material claim | Exact source symbol / line | Evidence class | Result |
|---|---|---|---|---|
| E1 | 8-week quotes and booked share published | `machinery.ts:206-233`, `:856-869` | source-verified | pass |
| E2 | Remaining crew-days and next available week published | `machinery.ts:214-232`; `contractor-capacity.ts#ContractorWeekQuote:212-221` | source-verified | pass |
| E3 | Booked week/field/locked cost published by a tool | `machinery.ts:1166-1189` (booking result); `observe-views.ts:2373-2381` (id/dueDay/amountCents, no field) | source-verified | partial (field absent in observation) |
| E4 | Stand maturity visible | field observations carry `cropStand.stage`; gate at `crop-completion.ts:788` | source-verified | pass |
| E5 | `allowExternalLabor` in observation | `observe.ts:1749` | source-verified | pass |
| E6 | Reputation score in observation | `observe-views.ts:2362-2369`; `observe.ts:1710` | source-verified | pass |
| E7 | Contractor view includes quotes/booked share/maturity/field | `observe.ts:1503-1513`; `observe-views.ts:2372-2384` | source-verified | fail (CCH-09) |
| E8 | Alerts name the exact gate that closed | `machinery.ts:1103`, `:1122`, `:996`, `dispatcher.ts:973`; `observe-alerts.ts#noticeEnablingTool` general helper | source-verified | partial |
| E9 | Next enabling tool named when stand not mature | none at `machinery.ts:1239-1243`, `:1280`, `:1415` | source-verified | fail (CCH-04) |
| E10 | `contractorSource` in shared market | `foundation.ts#sharedMarketReport:612-621` (no source label); `advanced-systems.ts:1808-1811` (label on `get_competitors`) | source-verified | drift (CCH-11) |
| E11 | Opportunity list names `hire_contractor` with prerequisites | `profit-opportunities.ts:296-300`; `observe.ts:1731-1744` validates tool reference | source-verified | pass |

## Full trace

- **Public tool/action + exact schema.** `get_observation` (built from `observe.ts#buildObservation`) plus `get_machinery_status`, `get_contractor_market`, `get_competitors` read tools; all generated closed schemas with `dry_run` only where applicable.
- **Registration / availability predicate.** Reads are phase `*` and provider-visible (`registry.ts#providerVisibleTools:520`); enabling-tool references validated by `enabling-tool-integrity.ts#validateRegisteredToolReference` (`observe.ts:1733`).
- **Handler.** `observe-views.ts:2372-2384` builds the contractor tail; `machinery.ts:206-233` and `:851-881` build quote views; `foundation.ts:817-819` dispatches `get_shared_market`.
- **Engine mutation.** None; observation is a reporting read.
- **Scheduler / Night caller.** Observation is a reserved reporting pass in `tick.ts#CANONICAL_SYSTEM_ORDER:41-42` with no tick-system factory (`tick.ts:17-20`); notices written by Night settlement appear on the next observation.
- **Persisted state + invariants.** `state.notices`, `state.scheduled`, `state.reputation` and field stands are the authoritative sources; `assertStateInvariants` runs on every tick (`tick.ts:103`).
- **Observation / alert.** `CONTRACTOR_BOOKING_SETTLED` / `EXPIRED` / `DEFERRED` notices (`coop-system.ts:434-473`, `:501-510`); `get_contractor_market` exposes `nextWeekWithCapacity`; booking rejection exposes `nextAvailableWeek`.
- **Ledger / NAV settlement.** No posting from observation; NAV shown through `buildObservation` follows terminal-basis rules (`lat.md/tools.md:19-24`, committed artifact).
- **Exact source symbols.** `engine/observe.ts#buildObservation`; `engine/observe-views.ts` contractor view; `engine/observe-alerts.ts#noticeEnablingTool`; `tools/registry/machinery.ts#get_machinery_status#get_contractor_market`; `tools/registry/foundation.ts#sharedMarketReport`; `tools/registry/advanced-systems.ts` competitor view; `engine/profit-opportunities.ts`.
- **Evidence class.** All source-verified. Committed-artifact intent: `lat.md/tools.md:19-24`, `lat.md/tool-catalog.md:37-43`. Runtime behavior **not re-probed**.

## Findings

CCH-09 (Medium), CCH-04 (High), CCH-11 (Low). Fixes and regression scenarios are in `findings-and-fixes.md`.
