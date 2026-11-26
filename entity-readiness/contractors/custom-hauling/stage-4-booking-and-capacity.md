# Stage 4 — Booking, lead time and capacity

**Stage verdict: Partially functional — contains the audit's Critical defect.** The capacity check, field validation, crew-day derivation, quote floor and specific `CONTRACTOR_UNAVAILABLE` code are live. But integer acres are not enforced in the future-booking branch, allowing a fractional locked cost to persist and crash the Night ledger posting (CH-01); the default quote is also 10× too low (CH-02). Evidence labels: **source-verified** throughout; runtime **not re-probed**.

## Evidence matrix

| Claim | Gate | Evidence (file:symbol:line) | Class | Result |
| --- | --- | --- | --- | --- |
| `bookContractor` scans 9 weeks ahead through `nextWeekWithCapacity` | Executed | `contractor-capacity.ts#bookContractor` :303–317 (`week <= weekIndex+8`), `#nextWeekWithCapacity` :177–188 | source-verified | Pass |
| Nonexistent `fieldId` rejected | Reachable | `machinery.ts:994–997` → `UNKNOWN_FIELD`; energy-site guard :998–1000 | source-verified | Pass |
| Phases outside M/A/E cannot be offered | Reachable | tool declaration `phase:'M/A/E'` :891; `registry.ts#isToolAvailableInPhase` `registry-types.ts:118–126`; **but** `dispatcher.ts#invokeToolCore` `findTool` :937 has no phase check | source-verified | Partial (CH-08) |
| Integer acres enforced | Reachable | Legacy path checks `Number.isSafeInteger(acres)` :905–908; future/immediate path only checks `typeof acres !== 'number' || acres <= 0 || acres > field.acres` :1003–1008 | source-verified | **Fail (CH-01)** |
| `crewDays = max(1, ceil(acres/10))` | Executed | `machinery.ts:1092` (future), `:1193` (immediate) | source-verified | Pass |
| A higher offer cannot create capacity | Effective | `contractor-capacity.ts#bookContractor` destructures only `{seed, service, weekIndex, crewDays}` :274; `offeredRateCents` ignored :270 | source-verified | Pass |
| 0% remaining yields specific, non-destructive `CONTRACTOR_UNAVAILABLE` | Observable / Recoverable | `contractorWeekQuote` returns quotedRate 0 at 0% :251–253; `bookContractor` returns failure result :312–317 (no throw); handler returns structured code + `nextAvailableWeek` :1100–1109 / :1201–1210 | source-verified | Pass |
| Successful booking persists week/field/acres/service/locked cost | Settled / durable | Persisted `dueDay` (=startDay), `amountCents` (=lockedCost), `productId` (=service), `quantity` (=crewDays), `supplierId` (=fieldId) :1149–1159; `weekIndex` and `acres` exist only in response :1171, :1181 | source-verified | Partial (CH-13) |
| Offered rate ≥ quote enforced | Effective | `quotedRatePerAcre = ceil(rateCents/10)` :1111; validation :1115–1129; unit defect :1130 | source-verified | Partial (CH-02) |
| Booking limit and unique IDs | Settled | `FOUNDATION_BOUNDS.maxContractorTerms` guard :1081–1090; sequence loop :1135–1143 | source-verified | Pass |

## Full trace

| Trace element | Source reality |
| --- | --- |
| Public tool/action + exact schema | `hire_contractor` action `hire_contractor`, phase `M/A/E` `machinery.ts:888–893`; schema (`input-schema-fallbacks.json#hire_contractor`) admits `service`, `operation`, `fieldId`/`field_id`, `acres`, `rate`/`rateCentsPerAcre`, `startDay`/`start_day`, `endDay`/`end_day`, `bookOnly`/`book_only`, `boundaryId`, `grade`, `cancellationPct`/`cancellation_pct`; `toolArgSchema('acres')` is `{type:'number'}` `input-schema-fallbacks.ts#toolArgSchema` :904–919 (no integer constraint) |
| Registration / availability predicate | `machinery.ts:885–890`, `registry.ts#TOOL_REGISTRY` :380–429, `registry.ts#availableToolsForState` :510–512, `dispatcher.ts:966–979` |
| Handler | `machinery.ts:894–1424`; future branch :1016–1191; immediate branch :1192–1424 |
| Engine mutation | `bookContractor` pure capacity decision `contractor-capacity.ts:265–318`; handler adds `contractor_booking` item :1160–1164; no cash/ledger at booking time (comment :1012–1015) |
| Scheduler/Night caller | `labor-system.ts#runNightDomainPasses` :606–611 → `coop-system.ts#settleDueContractorBookings` :402–515 (charge at due date) |
| Persisted state + invariants | `scheduled` item :1149–1159; due-year rollover :1131–1134; `assertStateInvariants` scheduled id/dueDay `invariants.ts:831, 942`; ledger-cash equality `:699–700` |
| Observation / alert | Response data `booked, bookingId, service, fieldId, acres, startDay, endDay, crewDays, quotedRatePerAcre, ratePerAcre, lockedCostCents, weekIndex, cancellationPenaltyCents` :1166–1189; `observe-views.ts#contractor` :2372–2384 (subset only) |
| Ledger / NAV settlement | No posting at booking; full locked cost posted once when due `coop-system.ts:480–492`; pending liability absent from NAV (CH-07) |
| Evidence class | source-verified |

**Conclusion.** Booking capacity mechanics are real and failure codes are specific. CH-01 makes a schema-valid call (`acres: 10.5`, quoted rate 71) persist `amountCents: 745.5`, which `ledger.ts#validateEntries` :399–402 rejects at Night — a harness fault — and CH-02 undercharges the default quote by 10×.
