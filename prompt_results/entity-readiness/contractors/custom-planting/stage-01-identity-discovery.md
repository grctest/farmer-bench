# Stage 1: Identity, service ID and discovery — Custom planting

**Stage verdict:** Partially functional (source-only). This stage was re-derived from current source; no runtime probe was authorized.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only; no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Evidence classes: **source-verified** (direct read of current `src/`), **committed-artifact** (dated prior report, not proof of current behavior), **runtime-probed** (none — no public-dispatcher probe was authorized), **historical** (superseded claim). Source-derived arithmetic can prove an impossibility but cannot prove a dispatcher path succeeds. No `bun test`, check chain or live provider was run.

## Complete trace (current source)

| Layer | Current-source trace | Evidence |
|---|---|---|
| Public tool / action and schema | `hire_contractor` (machinery domain, phase M/A/E, `available: externalLaborAllowed`) and read tools `get_machinery_status`/`get_contractor_market`/`get_shared_market` (`machinery.ts#machineryToolEntries:605+`; `hire-contractor.ts#hireContractorToolEntry:151-160`; `foundation.ts#sharedMarketReport`). Closed schemas via `exportToolSchemas` (`registry.ts:807-820`). | source-verified |
| Registration / availability predicate | Exactly one entry in `TOOL_REGISTRY`; `findTool` (registry.ts:675), `availableToolsForState` (registry.ts:715-734) applies the phase and external-labour guard (registry.ts:727-729). No shadow registration. | source-verified |
| Handler / engine mutation | `hireContractorToolEntry.invoke` (hire-contractor.ts:161-1223) resolves a real fieldId, validates integer acres, calls `bookContractor` (contractor-capacity.ts:352) and prices from `contractorWeekQuote` state truth. `crewDays = max(1, ceil(acres/10))`; caller rate never prices the job. Stage effect: Identity constants verified: BASE_RATE_CENTS.plant=3200, PEAK_WEEK.plant=6, SEASON_SPREAD_WEEKS=3, BASE_POOL_CREW_DAYS.plant=30, ceiling 8000c/acre (contractor-capacity.ts:60-99; commercial-helpers.ts:13). | source-verified |
| Scheduler / Night caller | Booked items (`kind: contractor_booking`) settle in `settleDueContractorBookings` (coop-system.ts:886-1201), invoked by the Night labour/finance pass (labor-system.ts:702); expiry and deferral use `settleBookingForfeiture` (coop-system.ts:501-559). | source-verified |
| Persisted state / invariants | `state.scheduled` contractor_booking item with effectKind, weekIndex, ratePerAcreCents, contractorSpec, dueYearIndex; `state.reputation.counterparties.contractor`; `assertStateInvariants` validates shape and bounds. | source-verified |
| Observation / alert | `buildObservation` -> `contractorView` (observe-views.ts:2921-3192) publishes bookings, quotes and nextAvailableWeek; `observe-alerts.ts:1630-1691` names cancel/rebook enabling tools; `contractorMarketView` (machinery.ts:446-496) feeds both read tools. | source-verified |
| Ledger / NAV settlement | `postLedgerEntry` debits `contractor_expense` (or `structures` for tiling) and credits cash once (hire-contractor.ts:1114-1126 immediate; coop-system.ts:1158-1170 Night); `scoreFarmRun` counts expense and any real inventory/field-state change in NAV. | source-verified |

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Service identity and constants | `contractor-capacity.ts#BASE_RATE_CENTS`, `#PEAK_WEEK`, `#SEASON_SPREAD_WEEKS`, `#BASE_POOL_CREW_DAYS` | source-verified |
| Registration and schema | `machinery.ts#machineryToolEntries`, `hire-contractor.ts#hireContractorToolEntry`, `registry.ts#exportToolSchemas` | source-verified |
| Handler / engine effect | `hire-contractor.ts#hireContractorToolEntry.invoke`, `contractor-capacity.ts#bookContractor` | source-verified |
| Night / settlement | `coop-system.ts#settleDueContractorBookings`, `#settleBookingForfeiture` | source-verified |
| Observation | `observe-views.ts#contractorView`, `observe-alerts.ts` contractor alerts | source-verified |
| Ledger / NAV / invariants | `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants` | source-verified |

## Findings touching this stage

- **C-01** (Medium, NOW-FIXED) — get_machinery_status now publishes the full multi-week quote table. See [findings-and-fixes.md](findings-and-fixes.md).
- **H-01** (Medium, NOW-FIXED) — hire_contractor now carries the externalLaborAllowed availability gate. See [findings-and-fixes.md](findings-and-fixes.md).
- **C-04** (Low, NOW-FIXED) — label and peak-week drift across engine, tool registry and design doc. See [findings-and-fixes.md](findings-and-fixes.md).

## Regression expectation (source-derived, not probed)

- Positive: a correctly-formed call through the trace above reaches the named handler, mutates the intended state and posts one balanced ledger entry.
- Negative: the guard paths in the trace reject with specific, non-destructive codes before cash or state moves. Neither outcome was executed in this audit.

## Now-fixed items relevant to this stage

- `C-01` — get_machinery_status now publishes the full multi-week quote table.
- `H-01` — hire_contractor now carries the externalLaborAllowed availability gate.
- `C-04` — label and peak-week drift across engine, tool registry and design doc.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding is open; planting-gate gaps remain Medium. Post-remediation context: External-labor availability gate and Night +2/-3 settlement resolved in `hire-contractor.ts` / `coop-system.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
