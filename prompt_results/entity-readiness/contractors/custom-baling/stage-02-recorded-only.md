# Stage 02 — What the hire does versus what it only records

**Stage verdict:** Functional within its stated recorded-only contract
(source-verified). The paid baling hire records crew-days/field/week/acres/
locked cost and posts the expense; it does not cure hay, set bale moisture, or
mint feed. No hidden perfect-hay path was found.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `hire_contractor` description (in `src/farmbench/tools/registry/machinery/hire-contractor.ts`) explicitly says `baling`, `hauling`, `trucking` are recorded-only and names `manage_forage` for the work. | source-verified |
| Reachable | Immediate baling call needs `service:'baling'`, a real `fieldId`, integer `acres`, external labour allowed and cash ≥ `ratePerAcre × acres`. No hidden domain prerequisite. | source-verified |
| Executed | Immediate path (`hire-contractor.ts` lines 900–1558): `opMap.baling = 'bale_straw'`, `effectNote = 'recorded'`; it allocates a complete `contractorOrder` with `operation:'bale_straw'` and no `effectData`, posts `contractor_expense`/`cash`, writes `hire_contractor_crew:<year>:<week>:baling` into `programsState.funds`, and adjusts contractor standing +2. No branch calls `applyFieldOperationCompletion` or forage code. | source-verified |
| Executed (booked) | Booked path persists `effectKind:'recorded_only'` on the `contractor_booking` scheduled item (`hire-contractor.ts` line ~755). Intersection of `RECORDED_ONLY_CONTRACTOR_SERVICES` = `baling`, `hauling`, `trucking`. | source-verified |
| Executed (Night) | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` calls `contractorBookingFieldEffect`, whose first guard returns `state` for `item.effectKind === 'recorded_only'`; then it posts the locked cost once and applies +2. The settlement notice is `recorded only — no grain moved; bale through manage_forage`. | source-verified |
| Effective | The only persisted baling effects are the scheduled item (booked), ledger posting, crew-day marker, completed `contractorOrder` (immediate), and contractor reputation. No `forage` windrow, `ForageLotRecord`, `hay` inventory lot, or field moisture/residue change is written. | source-verified |
| Observable | Immediate response sets `recordedOnly: true` and `nextEnablingTool: 'manage_forage'`; booked observation row sets `recordedOnly` and alert `contractor:baling:<id>` says cost only, curing/moisture risk stays with the farmer. | source-verified |
| Settled | Expense posts once (immediate at hire; booked at Night settlement). No second charge at work-order steps. | source-verified |
| Repeatable | Every baling hire for every year re-enters the same recorded-only branches; no feed mint accumulates. | source-verified |

## No hidden feed effect — call-graph proof

- `bookContractor` callers in `src/farmbench`:
  1. `src/farmbench/tools/registry/machinery/hire-contractor.ts` (booked path,
     line ~633) → scheduled item only.
  2. `src/farmbench/tools/registry/machinery/hire-contractor.ts` (immediate
     path, line ~832) → ledger + complete order + funds marker + reputation.
  3. `src/farmbench/engine/custom-job-market.ts` (line ~237) → custom jobs
     use `combine_harvest`/`till` services (not baling).
- `settleDueContractorBookings` is called only from
  `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (line 582) in
  the `labor` Night tick.
- `applyForageWorkOrderCompletion` is called only from
  `src/farmbench/engine/crop-operations.ts` when a `forage_field` work order
  completes; the contractor baling path never creates such an order or
  `effectData`.
- `baleForage` (in `src/farmbench/engine/forage.ts`) is the only place that
  mints `hay` inventory/provenance lots; it requires a windrow and is reached
  from `manage_forage` `bale_forage` work-order completion, not from
  `hire_contractor`.
- The only inventory created by a `bale_straw` work order is the owned
  `straw-bedding` product in `src/farmbench/engine/crop-operations.ts`
  (lines 2363–2390), and the contractor path never calls that completion.

**Conclusion:** paying 1400–3500¢/acre does **not** silently create perfect
hay. Curing, bale moisture and wet-bale combustion risk remain with the
farmer through `manage_forage`. The `lat.md` prose and prompt's recorded-only
design match the implementation.

## Findings escalated

- CB-AUD-05 (Medium): no connection between the baling hire and the field's
  swath/curing state; a paid window can predate a curing window.
