# Stage 7 - Lifecycle aging

## What this stage is for

Confirm that `financialLifecyclesNight` carries calendar-keyed lifecycle records across day 365 and settles or expires them on the right side of the boundary, and check adjacent calendar-keyed aging in the same Night openers.

## Traced path

1. `src/farmbench/engine/finance-system.ts#createFinanceSystem` runs only on Night and calls `communityComplaintsNight`, then `financialLifecyclesNight`, then `structuresWearNight` (lines 158-161) with `clock = context.completedClock`.
2. `src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight` (lines 29-39) forwards to `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles`.
3. That sweep settles expiring options (`optionExpired`), expires negotiation sessions, settles or expires ecosystem records, closes land auctions and expires rent renegotiations (`financial-lifecycle.ts` lines 81-382).

Each comparator was read:

| Record | Comparator | Boundary handling |
| --- | --- | --- |
| Option position | `src/farmbench/engine/options.ts#optionExpired` lines 488-497 | `yearIndex > expiresYearIndex` or same year and `day >= expiresDay` - monotone |
| Negotiation session | `src/farmbench/engine/negotiation.ts#isExpired` lines 444-459 | same-year pair, missing year means never expires |
| Ecosystem record | `src/farmbench/engine/ecosystem-markets.ts#ecosystemRecordExpired` lines 791-803 | same-year pair, missing year means never expires |
| Land auction | `src/farmbench/engine/lease-engine.ts#landAuctionLotExpired` lines 1091-1103 | same-year pair |
| Rent renegotiation | `src/farmbench/engine/lease-engine.ts#expireRentRenegotiations` lines 1810-1839 | absolute ordinal `yearIndex * 365 + day - 1` |

## What works

- The lifecycle sweep has a live caller in the Night composer, and the ecosystem-program seam is forwarded from the catalog (`src/farmbench/engine/systems.ts` lines 111 and 209-211).
- Records that carry both a year index and a day are compared lexicographically or on absolute ordinals, so year 1 day 1 correctly sorts after year 0 day 365. Nothing resets them.
- Settlement notices are stamped with the real clock and deduplicated by stable ids, so a boundary settlement is observable.
- `resetFoodBankIntake` computes its reset date from a true ordinal (`src/farmbench/engine/community.ts` lines 325-341).

## What is broken or missing for an agent

- **F-06 (Low)**: lifecycle records that lack a year field never expire. `ecosystemRecordExpired` returns `false` when `endsYearIndex`/`endsDay` are missing (lines 796-798), and `isExpired` returns `false` when a negotiation lacks `expiresYearIndex`/`expiresDay` (lines 449-454). Legacy or partially migrated records therefore age forever instead of carrying across.
- **F-07 (Low)**: `structuresWearNight` keys monthly wear to `ctx.clock.day % 30` (`src/farmbench/engine/finance/structure-wear-night.ts` line 21), a crop-year day that restarts at the boundary. Wear falls on days 30...360 in year 0 and again on day 30 of year 1: the gap between day 360 and day 30 is 35 days, not 30. It continues, but the cadence is not calendar-continuous.
- **F-08 (Low)**: the complaint-notice dedupe in `communityComplaintsNight`'s callees uses `(notice.day ?? 0) > clock.day - 7` without a year check (`src/farmbench/engine/community.ts` lines 1548, 1599 and 1705). During the first seven days of year 1 the threshold is <= 0, so any historical complaint notice from any year suppresses new ones.
- `patronageSettlesTonight` and the insurance settlement key on `clock.day === 365` each year (`finance-system.ts` line 158, `src/farmbench/engine/finance/insurance-night.ts` line 187). That is annual by design, but it means a multi-year run repeats year-end settlement passes; this lens did not audit whether every one of them is year-idempotent.

## Fixes

- Treat a missing year field as year 0, or reject the record at restore, instead of treating it as immortal (F-06).
- Key structure wear to an absolute ordinal (`absoluteRunDay(yearIndex, day) % 30`) so the cadence is continuous (F-07).
- Compare notice year and day together, or use `clockAtTick`/an absolute ordinal, in the three dedupe windows (F-08).
- Add a multi-year finance regression that expires one record of each kind just after the boundary.

## Cross-references

- `lat.md/finance-night.md#Lifecycle and structure wear`
- `lat.md/finance.md#Finance and capital#Lifecycles and reports`
- `lat.md/core-primitives.md#Calendar`
- Findings: F-06, F-07, F-08
