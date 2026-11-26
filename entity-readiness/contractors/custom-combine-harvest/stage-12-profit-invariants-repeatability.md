# Stage 12 — Profit, invariants and repeatability

Stage 12 asks whether a fixed-seed 365-day season can reconcile quote → booking → penalty/honour → locked cost → grain → NAV and repeat in a second season with reseeded pools and durable standing, while guard paths fail safely. Verdict: **not runtime-proven and partially supported at source level** — deterministic date/seed math, unique IDs and once-only postings are source-verified, but fractional-acres input can crash a tick, future bookings break the grain/NAV reconciliation, and pool state is not reseeded by year (CCH-02, CCH-01, CCH-12). No dispatcher probe was run; no profitability result is claimed. No runtime probe was run.

## Gate assessment

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | All tools registered once and provider-visible |
| Reachable | Pass | Seed/ruleset/scenario/horizon recorded; no hidden state for standard opening |
| Executed | Partial | Immediate path executes; future path executes a money-only settlement |
| Effective | Fail for future path | No tonnage, no reputation gain, no maturity gate |
| Observable + recoverable | Partial | Rejection codes specific; no enabling tool on immature stand |
| Settled + durable | Partial | Ledger/score survive ticks; invalid fractional booking can break tick |
| Repeatable + economical | Not verifiable by source alone | No runtime season executed; cross-year pool state drifts |

## Evidence matrix

| # | Material claim | Exact source symbol / line | Evidence class | Result |
|---|---|---|---|---|
| E1 | Clock advances 1460 ticks/year; ticks check invariants | `tick.ts#runTick:80-106`; `clock.ts#PHASE_WINDOWS` (committed doc `lat.md/simulation.md:7-11`) | source-verified | pass |
| E2 | Quote/booking math is seed-addressed and deterministic | `contractor-capacity.ts#contractorPoolCrewDays:98-106`, `#contractorBookedShare:125-135`; `core/rng.ts#RNG_STREAMS` | source-verified | pass |
| E3 | Booking IDs unique, notices deduplicated | `machinery.ts:1135-1143`; `core/ids.ts#uniqueNoticeId`; `coop-system.ts:417-418` | source-verified | pass |
| E4 | Ledger balanced each tick | `invariants.ts:123` (`assertLedger`); `ledger.ts#assertLedgerBalanced:214` | source-verified | pass |
| E5 | Invariants reject duplicate scheduled/work-order/inventory ids | `invariants.ts#assertUniqueIds:789-838` | source-verified | pass |
| E6 | Fractional booked cost breaks Night post / tick | `machinery.ts:1130` → `coop-system.ts:488` → `ledger.ts#validateEntries:402`; `tick.ts:103` | source-verified | fail (CCH-02) |
| E7 | Full-cost future settlement has no grain/NAV upside | `coop-system.ts:398`, `:479-512` | source-verified | fail (CCH-01) |
| E8 | Pools/quotes reseed in year 2 | `contractorPoolCrewDays` has no year parameter; `machinery.ts#bookedCrewDaysForWeek:105-118` ignores `dueYearIndex` | source-verified | fail (CCH-12) |
| E9 | Reputation persists across year boundary | `reputation.ts#adjustReputation:142-149`; `invariants.ts:131` | source-verified | pass |
| E10 | Guard paths fail safely (unavailable, field, phase, quote, labour, immature) | `machinery.ts:1103`, `:996`, `:891`, `:1122`, `registry.ts:510`, `machinery.ts:1239-1243` (immature record-only) | source-verified | partial (CCH-04) |
| E11 | Published reference is profitability-checked, not a per-service proof | `README.md:3-5`, `CHANGELOG.md:3-9`, `lat.md/validity-evidence.md:7-19` | committed-artifact | not a service-level result |
| E12 | A fixed-seed 365-day run reaches terminal state without harness faults | not executed | runtime-probed | **not re-probed** |

## Full trace

- **Public tool/action + exact schema.** Whole service surface: `get_machinery_status`, `get_contractor_market`, `get_competitors`, `get_shared_market`, `hire_contractor`, `cancel_contractor_booking`; per-tool closed fallback schemas from `input-schema-fallbacks.json`; dispatch validation at `tool-validation.ts#validateToolArgs:39-71`.
- **Registration / availability predicate.** `registry.ts#TOOL_REGISTRY:380`, `#TOOL_BY_NAME:432`, `#availableToolsForState:498`, `#providerVisibleTools:520`; `dispatcher.ts#invokeToolCore:881-1407`; external-labour gate at `:968-979`.
- **Handler.** Both booking branches and cancellation in `machinery.ts:894-1503`; no separate settlement handler.
- **Engine mutation.** Immediate: field stand, inventory lot, harvest log, ledger, cash, workOrders, reputation, owned-machine wear. Future: scheduled item then Night ledger debit and item removal. Cancel: ledger debit, cash, scheduled removal, reputation.
- **Scheduler / Night caller.** `tick.ts#runTick:80-106` → `systems.ts#createStandardSystems:195-197` → `labor-system.ts#runNightDomainPasses:583-614` → `coop-system.ts#settleDueContractorBookings:402-514`; `scheduler/index.ts#runScheduler` handles other work orders but not contractor bookings.
- **Persisted state + invariants.** `assertStateInvariants` (`invariants.ts:89-149`) at every tick and snapshot read; scheduled item uniqueness but no contractor-specific field validation (`invariants-extra.ts:613-641`).
- **Observation / alert.** `buildObservation` notices/requests/postings; `get_contractor_market` history via `contractorWeekQuote`; no seeded quote-history seam (quotes recomputed from seed+week).
- **Ledger / NAV settlement.** `contractor_expense`/cash postings once per honoured booking/cancellation; NAV via `scoring.ts#computeNav:635-640` and `#scoreFarmRun:813-852`; grading/drying/dock math in `crop-completion.ts:995-1195`.
- **Exact source symbols.** `tools/registry.ts#TOOL_REGISTRY#availableToolsForState`; `runner/dispatcher.ts#invokeToolCore`; `tools/registry/machinery.ts#hire_contractor#cancel_contractor_booking`; `engine/coop-system.ts#settleDueContractorBookings`; `engine/labor-system.ts#runNightDomainPasses`; `engine/tick.ts#runTick`; `engine/state/invariants.ts#assertStateInvariants`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `core/rng.ts#RNG_STREAMS`.
- **Evidence class.** Source-verified for all code claims; committed-artifact for README/CHANGELOG/reference statements; **no runtime-probed claim**. Profitability of this entity is **not established** by the published whole-farm reference (README.md:3-5), and no seed-1/seed-3 dispatcher run was performed.

## Findings

CCH-02 (Critical), CCH-01 (Critical), CCH-12 (Low). Fixes and regression scenarios are in `findings-and-fixes.md`.
