# Stage 4 — Booking, lead time, and capacity

Verdict: **Partially functional** (scan/crew-day logic correct; fraction-acre guard missing and field/phase checks are narrower than the contract). Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol / file:line | Evidence class | Result |
|---|---|---|---|
| 9-week scan via `nextWeekWithCapacity` | `contractor-capacity.ts#bookContractor` 303–315 (loop `weekIndex..weekIndex+8`), `#nextWeekWithCapacity` 177–188 | source-verified | pass |
| Nonexistent `fieldId` rejected | `machinery.ts:994–997` (`UNKNOWN_FIELD`) | source-verified | pass |
| Phases outside M/A/E excluded | `machinery.ts:891` phase `M/A/E`; `registry.ts#isToolAvailableInPhase`, `availableToolsForState` 498–517; `dispatcher.ts#invokeToolCore` 881 | source-verified | pass |
| Integer acres enforced | `machinery.ts:1003–1009` checks type/positivity/`<= field.acres` only; **no `Number.isSafeInteger`**; legacy path does check at 905–908 | source-verified | **fail (`TDI-H1`)** |
| `crewDays = max(1, ceil(acres/10))` | `machinery.ts:1092` (future), `:1193` (immediate) | source-verified | pass |
| Higher offer cannot create crew-days | `contractor-capacity.ts#bookContractor` 278–283 uses `remainingCapacityPct`/pool only; `offeredRateCents` is never read in the capacity decision (signature 265–273) | source-verified | pass |
| `CONTRACTOR_UNAVAILABLE` at 0% is specific and non-destructive | `contractor-capacity.ts:312–317` (state returned unchanged by handler `machinery.ts:1100–1110`, `1201–1210`); code registered `tool-codes.ts:184` | source-verified | pass |
| Booked week/field/acres/service/locked cost persist for the real till completion | `machinery.ts:1149–1159` (booking item); `coop-system.ts#contractorBookingFieldEffect` 328–331 resolves field from `supplierId`, builds work order 280–318, applies effect 389–397 | source-verified | pass for the **till** completion; drainage missing (`TDI-C1`) |
| Booking ID uniqueness | `machinery.ts:1135–1143` sequence loop over existing booking ids | source-verified | pass |
| Overpaying cannot mint cash | booking holds no cash (`machinery.ts:1013–1015`, `1160–1164`); settlement debits exactly `lockedCostCents` (`coop-system.ts:480–492`) | source-verified | pass |

## Full trace

- **Public tool/action + exact schema:** `hire_contractor` with `service`, `fieldId`, `acres`, `startDay`/`bookOnly`, `endDay`, `rateCentsPerAcre`, `cancellationPct`, `boundaryId`, `grade`; all present in `input-schema-fallbacks.json#tools.hire_contractor`. Aliases `field_id`/`start_day`/`book_only` normalized partly by `registry-types.ts#normalizeToolArgKeys` 276–294 (`field_id → fieldId` at 210) and directly read by `stringArgAny`/`??` in the handler.
- **Registration / availability predicate:** order 72, phase `M/A/E`, external-labour gate (`registry.ts:510–512`, `tool-codes.ts:95–100`, `dispatcher.ts:966–979`). `normalizeToolArgKeys` applied at `dispatcher.ts:1387`.
- **Handler:** `machinery.ts:894–1425`. `bookContractor` call at 1093–1099 (future) and 1194–1200 (immediate).
- **Engine mutation:** appends `scheduled` item (future, 1160–1164) or, for immediate use, applies field operation + posts ledger + wear/fuel + appends completed work order + `adjustReputation(+2)` (1236–1406).
- **Scheduler/Night caller:** booked item is consumed at Night by `labor-system.ts:606–611` → `coop-system.ts:402–515`; due check compares `(dueYearIndex??year)*365+dueDay <= now` (`coop-system.ts:408–414`).
- **Persisted state + invariants:** `scheduled[]` item shape `{id, dueDay, dueYearIndex, kind:'contractor_booking', amountCents, productId, quantity, unit:'crew-days', supplierId}` (`machinery.ts:1149–1159`). `state.finance.cashCents` unchanged at booking. `assertStateInvariants` runs each tick (`tick.ts#runTick`).
- **Observation / alert:** `buildObservation` publishes booking id/dueDay/amount (`observe-views.ts:2372–2384`); 8-week quote/next-week fields are tool-only (`TDI-L3`). `CONTRACTOR_UNAVAILABLE` from the hire call is specific and non-destructive.
- **Ledger / NAV settlement:** none at booking; one debit `contractor_expense` at settlement/immediate use. `final` cost = `ratePerAcre * acres` (`machinery.ts:1130, 1213`). Fractional acres → `postLedgerEntry` integer check (`ledger.ts:402`) throws `TypeError` → `classifyToolError` HARNESS_ERROR (`tool-codes.ts:667–680`, `dispatcher.ts:1390–1406`) — `TDI-H1`.
- **Exact source symbols:** `contractor-capacity.ts:177–188, 265–318`; `machinery.ts:891, 994–1009, 1092–1099, 1111–1159, 1192–1213, 1317–1329`; `coop-system.ts:280–318, 402–515`; `ledger.ts:389–407`; `tool-codes.ts:667–680`.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

Exposed **pass** · Reachable **pass** · Executed **pass** · Effective **pass** · Observable+recoverable **partial** (`TDI-L3`) · Settled+durable **partial** (`TDI-H1`) · Repeatable+economical **pass**.

Findings: `TDI-H1` (High), `TDI-L3` (Low), `TDI-C1` (downstream).
