# Stage 4 - Booking, lead time and capacity

**Claim under test:** `bookContractor` scans ahead through `nextWeekWithCapacity`, rejects a nonexistent field, rejects phases outside M/A/E, enforces integer acres and `crewDays = max(1, ceil(acres/10))`, never lets an offer buy capacity, persists week/acreage/service/locked cost, and fails non-destructively at 0%.

## Verdict: Partially functional

The booking contract is largely implemented, but the immediate path does not draw the pool (`CH-02`), the published `nextAvailableWeek` can exceed bookable capacity at trusted standing (`CH-04`), and the documented 9-week scan is an 8-week horizon (`CH-05`).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Real field required | `src/farmbench/tools/registry/machinery/hire-contractor.ts:277-280` (`UNKNOWN_FIELD`), energy-site and use checks `:281-324` | source-verified | Pass |
| Phase restricted to M/A/E | tool `phase: 'M/A/E'` `src/farmbench/tools/registry/machinery/hire-contractor.ts:196`; dispatcher phase lock `src/farmbench/runner/dispatcher.ts:1100-1114` | source-verified | Pass |
| Integer acres | `src/farmbench/tools/registry/machinery/hire-contractor.ts:341-354` | source-verified | Pass - safe integer > 0 |
| Whole-field acreage settles | `src/farmbench/tools/registry/machinery/hire-contractor.ts:355-364` | source-verified | Pass - a smaller caller value cannot under-price |
| `crewDays = max(1, ceil(acres/10))` | `src/farmbench/tools/registry/machinery/hire-contractor.ts:493,702` | source-verified | Pass |
| Offer cannot create capacity | `src/farmbench/engine/contractor-capacity.ts:354-431` (`offeredRateCents` never read) | source-verified | Pass |
| Offer below quote refused | `src/farmbench/tools/registry/machinery/hire-contractor.ts:578-593,742-763` | source-verified | Pass |
| Higher offer discarded, quote charged | `src/farmbench/tools/registry/machinery/hire-contractor.ts:596-604,759-763` | source-verified | Pass |
| Booking persists week/acres/service/cost/spec | `src/farmbench/tools/registry/machinery/hire-contractor.ts:633-665` | source-verified | Pass |
| Booking item valid under invariants | `src/farmbench/engine/state/invariants-extra.ts:737-765` | source-verified | Pass |
| 0% capacity rejected non-destructively | `src/farmbench/engine/contractor-capacity.ts:396-431`; `hire-contractor.ts:713-734` | source-verified | Pass - pure result, no state write |
| Physical cap on booking | `src/farmbench/engine/contractor-capacity.ts:385-395` | source-verified | Pass |
| Physical cap on hints/readout | `src/farmbench/engine/contractor-capacity.ts:238-264`; `src/farmbench/tools/registry/machinery.ts:483-505` | source-verified | Fail - adjusted percentage only (`CH-04`) |
| Scan horizon | `src/farmbench/engine/contractor-capacity.ts:415-417` (8 quotes); `hire-contractor.ts:495-530` rejects beyond `currentWeek + 7` | source-verified | Diverges from the prompt's 9-week contract (`CH-05`, Low) |
| Persisted `startDay` | `src/farmbench/tools/registry/machinery/hire-contractor.ts:647-656`; type `src/farmbench/engine/state/record-state.ts:97-114` lacks it | source-verified | Fail - undeclared field (`CH-09`, Low) |
| Reputation cannot fabricate crew-days | `src/farmbench/engine/contractor-capacity.ts:385-395` caps at physically free crew-days | source-verified | Pass at booking; readout differs (`CH-04`) |
| Immediate hire draws pool | `src/farmbench/tools/registry/machinery/hire-contractor.ts:701-712` vs `:1088-1153` | source-verified | Fail (`CH-02`) |

## Trace

- **Public tool/action.** `hire_contractor { service, fieldId, acres?, startDay?, endDay?, bookOnly?, rateCentsPerAcre?, boundaryId?, grade?, cropId?, seedUnits?, seedLotId? }`.
- **Registration and availability.** `externalLaborAllowed`; phase `M/A/E`.
- **Handler.** `bookContractor` is called for both immediate (`:703-712`) and booked (`:538-549`) work with a per-week own-booking lookup.
- **Engine mutation.** Booked: appends one `contractor_booking` scheduled item. Immediate: no capacity state.
- **Scheduler/Night caller.** Booked items settle at Night through `settleDueContractorBookings`.
- **Persisted state and invariants.** `amountCents`, `quantity` (crew-days), `productId`, `supplierId`, `effectKind`, `acres`, `weekIndex`, `ratePerAcreCents`, `contractorSpec`.
- **Observation and alerts.** Booking list publishes id, due day/year, amount, service, field, week, crew-days, rate, status `locked`, maturity stage, enabling tool, remaining capacity, recorded-only flag and cancellation penalty.
- **Ledger/NAV.** No cash at booking; settlement posts later.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `CH-02` (High), `CH-04` (Medium), `CH-05` (Low), `CH-09` (Low): see [findings-and-fixes.md](findings-and-fixes.md).
