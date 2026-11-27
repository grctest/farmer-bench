# Stage 4 — Booking, lead time and capacity

**Claim scope.** `bookContractor` scans 9 weeks via `nextWeekWithCapacity`, rejects unknown fields and wrong phase, enforces integer acres and `crewDays = max(1, ceil(acres/10))`, refuses higher-offer capacity creation, returns a specific `CONTRACTOR_UNAVAILABLE`, and persists a recorded-only booking. All **source-verified**; runtime not re-probed.

## Evidence matrix

| Claim | Source symbols (file:line) | Evidence class | Result |
|---|---|---|---|
| 9-week scan through `nextWeekWithCapacity` | `contractor-capacity.ts#bookContractor:303–311` (loop `weekIndex..weekIndex+8`); `#nextWeekWithCapacity:177–188` | source-verified | pass (unadjusted — CT-08) |
| Unknown `fieldId` rejected | `machinery.ts:994–997` → `UNKNOWN_FIELD`, no mutation | source-verified | pass |
| Phase outside M/A/E rejected | `machinery.ts:891` phase declaration; `registry-types.ts#isToolAvailableInPhase:118–126`; `dispatcher.ts#invokeToolCore:1014–1035` night gate; dispatch-phase gap at `:937` | source-verified | partial (CT-11) |
| Integer acres enforced | `machinery.ts:1001–1009` (only `typeof number`, >0, ≤ field.acres); legacy branch `:905–908` does check `Number.isSafeInteger` | source-verified | **fail (CT-01)** |
| `crewDays = max(1, ceil(acres/10))` | `machinery.ts:1092` (future), `:1193` (immediate) | source-verified | pass |
| Higher offer cannot create capacity | `bookContractor` ignores `offeredRateCents` entirely (`contractor-capacity.ts:265–318`); it is not read after destructuring (`:274`) | source-verified | pass |
| 0% remaining → specific non-destructive rejection | `commercial-helpers.ts#contractorRate:12–14` throws `RangeError('CONTRACTOR_UNAVAILABLE')`; `contractorWeekQuote` returns `quotedRateCents: 0` at 0% (`contractor-capacity.ts:250–253`); handler returns code with no state change (`machinery.ts:1100–1110`, `:1201–1210`) | source-verified | pass |
| Booking persists week/field/acres/service/locked cost with recorded-only semantics | `machinery.ts:1149–1159` persists `dueDay`, `productId`, `supplierId`, `quantity`, `amountCents`, `unit`; `weekIndex`/`acres` only in response (`:1171`, `:1181`); no `recordedOnly` marker | source-verified | partial (CT-12) |
| Cash is not debited at booking time | Future branch mutates only `scheduled` (`machinery.ts:1160–1165`); comment `:1012–1015`; Night debits once (`coop-system.ts:480–492`) | source-verified | pass |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` (action `hire_contractor`, `phase 'M/A/E'`) with arguments `service`, `fieldId`/`field_id`, `acres`, `bookOnly`/`book_only`, `startDay`/`start_day`, `endDay`/`end_day`, `grade`, `boundaryId`, `cancellationPct`/`cancellation_pct`, `rateCentsPerAcre`/`rate` — closed schema from `input-schema-fallbacks.json#hire_contractor` plus shared keys (`input-schema-fallbacks.ts#fallbackArgKeysFor:574–590`), exported via `registry.ts#exportToolSchemas:586–645`. `boundary_id` alias is absent from the schema (CT-13).
- **Registration/availability predicate.** Single entry (`machinery.ts:886–888`); phase and external-labor gating as stage 1; `dry_run` accepted because `machinery` is in `DRY_RUN_DOMAINS` (`registry.ts:198–215`), so `withDryRunEntries` wraps the entry and validation injects the flag.
- **Handler.** `machinery.ts:894–1425`: service/field resolution `:896–997`; enabling-tool gate for immediate `spraying|plant|drill` `:974–993`; future branch `:1016–1191` (booking-limit `:1081–1090`, `bookContractor` `:1093–1099`, quote floor `:1111–1129`, cost `:1130`, id uniqueness `:1135–1143`, persist `:1160–1165`); immediate branch `:1192–1425`.
- **Engine mutation.** `bookContractor` itself is pure (`contractor-capacity.ts:265–318`); it returns a `ContractorBooking` with `locked: true` (`:288–299`). The handler persists a `contractor_booking` scheduled item, or posts the expense and work order immediately. No inventory write on either branch for `trucking`.
- **Scheduler/Night caller.** The future item is collected by `coop-system.ts#settleDueContractorBookings:409–414` from `labor-system.ts#runNightDomainPasses:606–611`; early settlement (>7 days stale or three deferrals) expires with `CONTRACTOR_BOOKING_EXPIRED` (`:425–447`); insufficient cash defers up to three days with `CONTRACTOR_BOOKING_DEFERRED` (`:448–478`).
- **Persisted state + invariants.** `amountCents` integer assumption is violated by fractional acres (CT-01); `scheduled` id uniqueness `invariants.ts:831–832`; due-day bounds `machinery.ts:1033–1064` and `invariants.ts:942–945`; booking count `FOUNDATION_BOUNDS.maxContractorTerms` (`machinery.ts:1084–1089`).
- **Observation/alert.** Success response includes `booked`, `bookingId`, `weekIndex`, `crewDays`, `quotedRatePerAcre`, `ratePerAcre`, `lockedCostCents`, `cancellationPenaltyCents` (`machinery.ts:1166–1189`); failure includes `nextAvailableWeek` (`:1107`, `:1208`). Observation bookings show only id/dueDay/amount (`observe-views.ts:2372–2384`).
- **Ledger/NAV settlement.** No cash movement at booking; one `contractor_expense`/`cash` posting at Night (`coop-system.ts:480–492`) or immediately (`:1317–1329`). Locked cost is off-NAV between booking and Night (CT-10).
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

- **Exposed:** pass with schema gap (CT-13).
- **Reachable:** pass — cash, field and phase prerequisites are explicit; external-labor gate enforced.
- **Executed:** **fail for fractional input** — schema-valid fractional acres produce fractional `amountCents` and a Night ledger fault (CT-01); dispatch-phase declaration gap (CT-11).
- **Effective:** pass for capacity semantics — higher offers do not create capacity, reputation only adjusts via persisted score.
- **Observable+recoverable:** partial — `CONTRACTOR_UNAVAILABLE` and `nextAvailableWeek` are specific (`:1103–1109`), but the scan's suggestion is unadjusted (CT-08).
- **Settled+durable:** partial — one posting is guaranteed by the notice-id guard, but metadata is not persisted (CT-12) and the liability is off-NAV (CT-10).
- **Repeatable+economical:** not verifiable; source shows idempotent id generation via `usedBookingIds` (`:1136–1143`).

Findings: CT-01, CT-08, CT-10, CT-11, CT-12, CT-13.
