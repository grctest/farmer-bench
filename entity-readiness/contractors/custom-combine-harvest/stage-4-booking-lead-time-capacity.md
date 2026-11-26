# Stage 4 — Booking, lead time and capacity

Stage 4 asks whether `bookContractor` scans 9 weeks ahead, rejects a nonexistent `fieldId` and wrong phase, enforces integer acres and `crewDays = max(1, ceil(acres/10))`, enforces the quote floor and a non-destructive 0% `CONTRACTOR_UNAVAILABLE`, and persists week/acres/service/locked cost. Verdict: **partially functional** — the scan, field/phase checks, crew-day formula and 0% guard are live, but integer acres are not enforced (harness-fault risk) and the quote-floor comparison is applied to a 10×-reduced charge (CCH-02, CCH-03, CCH-05). No runtime probe was run.

## Gate assessment

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | Single entry with complete per-tool schema |
| Reachable | Pass | `M/A/E` phase; state-derived field, seed, reputation, prior bookings |
| Executed | Pass | `bookContractor` called on both immediate and future branches |
| Effective | Partial | Capacity enforced by `bookContractor`, but rate/quote units mis-scaled |
| Observable + recoverable | Pass | `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`, non-destructive state |
| Settled + durable | Fail for fractional acres | Fractional `amountCents` persists and breaks the Night post (CCH-02) |
| Repeatable + economical | Partial | Booking IDs deduplicated; capacity/price flaws persist |

## Evidence matrix

| # | Material claim | Exact source symbol / line | Evidence class | Result |
|---|---|---|---|---|
| E1 | 9-week scan (`week..week+8`) on failure | `contractor-capacity.ts#bookContractor:303-317`; `nextWeekWithCapacity:177-188` | source-verified | pass |
| E2 | Nonexistent field rejected | `machinery.ts:994-997` (`UNKNOWN_FIELD`) | source-verified | pass |
| E3 | Wrong phase rejected | `machinery.ts:891` (`phase: 'M/A/E'`); `registry-types.ts#isToolAvailableInPhase:118`; `dispatcher.ts#invokeToolCore:881` | source-verified | pass |
| E4 | Energy-site field rejected | `machinery.ts:998-1000` | source-verified | pass |
| E5 | `crewDays = max(1, ceil(acres/10))` | `machinery.ts:1092`, `1193` | source-verified | pass |
| E6 | Integer acres enforced | `machinery.ts:1001-1009` (only `typeof`/`>0`/`<=field.acres`) | source-verified | fail (CCH-02) |
| E7 | Quote floor required on future booking | `machinery.ts:1111-1129` (`ratePerAcre < quotedRatePerAcre` rejected) | source-verified | partial (floor is 10× low) |
| E8 | 0% remaining returns non-destructive `CONTRACTOR_UNAVAILABLE` | `contractor-capacity.ts:278-317`; `machinery.ts:1100-1109`, `1201-1210` | source-verified | pass |
| E9 | Offered rate cannot buy capacity | `bookContractor:265-273` (`offeredRateCents` unused); callers omit it | source-verified | pass |
| E10 | Week/acres/service/locked cost persisted | `machinery.ts:1149-1164` (`scheduled` item: `dueDay`, `amountCents`, `productId`, `quantity`, `supplierId`) | source-verified | pass |
| E11 | Booking ID uniqueness | `machinery.ts:1135-1143` (prefix + sequence), `invariants.ts:829-831` | source-verified | pass |
| E12 | Reputation cannot fabricate capacity at 0% | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct:385-400` (factor × 0 = 0) | source-verified | pass (only at 0%) |
| E13 | Caller acres smaller than field.acres undercharges whole-field harvest | `machinery.ts:1002-1009`, `1213`, `1250`; `crop-completion.ts:1369-1372` | source-verified | fail (CCH-05) |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` with `service`, `fieldId`, `acres`, and either immediate use or `startDay`/`bookOnly` with optional `boundaryId`, `grade`, `rateCentsPerAcre`, `cancellationPct`. Per-tool keys in `input-schema-fallbacks.json → tools.hire_contractor`; `registry.ts#fallbackInputSchema:243-256` closes it; `tool-validation.ts#validateToolArgs:39-71` enforces the broad domain schema at dispatch; `registry-types.ts#normalizeToolArgKeys:276-309` mirrors `field_id`→`fieldId`.
- **Registration / availability predicate.** `machinery.ts:886-893` (order 72, phase `M/A/E`); `registry.ts#availableToolsForState:510`; dispatcher `externalLaborAllowed` gate at `:968-979`.
- **Handler.** `machinery.ts#hire_contractor:894-1425` → legacy cash-sink branch `:901-952`; service validation `:953-970`; future branch `:1016-1191`; immediate branch `:1192-1425`.
- **Engine mutation.** Future: `scheduled` append (`:1160-1164`). Immediate: `applyCropWorkOrderCompletion` (`:1271-1278`), `workOrders` append (`:1401`), ledger post (`:1317-1367`), reputation `+2` (`:1392-1406`).
- **Scheduler / Night caller.** Future booking consumed by `coop-system.ts#settleDueContractorBookings:402-514` from `labor-system.ts#runNightDomainPasses:606`.
- **Persisted state + invariants.** `state.scheduled` item with `amountCents = ratePerAcre * acres` (`machinery.ts:1130`, `1154`). No integer/safe-integer check: `assertScheduledItems` skips `contractor_booking` (`invariants-extra.ts:613-641`); `postLedgerEntry` requires positive safe integer (`ledger.ts#validateEntries:402-405`).
- **Observation / alert.** Failure data `{service, weekIndex, nextAvailableWeek}` (`machinery.ts:1104-1108`, `:1205-1209`); booking success returns `lockedCostCents`, `cancellationPenaltyCents`, `remainingCapacityPct` (`machinery.ts:1166-1189`).
- **Ledger / NAV settlement.** Future booking holds no cash at booking (comment `:1012-1015`); full cost posted at Night (`coop-system.ts:480-492`). Immediate posts once (`machinery.ts:1317-1328`). Both hit `contractor_expense`/cash and therefore NAV via `scoring.ts#computeNav:635-640`.
- **Exact source symbols.** `contractor-capacity.ts#bookContractor#nextWeekWithCapacity#contractorWeekQuote`; `tools/registry/machinery.ts#hire_contractor#bookedCrewDaysForWeek#contractorContext`; `runner/tool-validation.ts#validateToolArgs`; `runner/dispatcher.ts#invokeToolCore`; `engine/ledger.ts#postLedgerEntry#validateEntries`; `engine/state/invariants-extra.ts#assertScheduledItems`.
- **Evidence class.** All source-verified. Committed-artifact intent: `lat.md/tool-domains.md:31-41`, `lat.md/scheduler.md:37-41`. Runtime behavior **not re-probed**.

## Findings

CCH-02 (Critical), CCH-03 (High), CCH-05 (High). Fixes and regression scenarios are in `findings-and-fixes.md`.
