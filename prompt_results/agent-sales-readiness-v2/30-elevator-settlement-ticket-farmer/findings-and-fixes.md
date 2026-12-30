# Findings and fixes

Audit of `prompts/sales-prompts/30-elevator-settlement-ticket-farmer.md` against
the current tree on 2026-12-29. Evidence classes: `source-verified` and
`runtime-probed` (fixed seed `1`:

- `run/probe-elevator-loop.ts` (output: `run/probe-elevator-loop.output.txt`)
- `run/probe-matrix.ts` (output: `run/probe-matrix.output.txt`)
- `run/probe-season.ts` (output: `run/probe-season.output.txt`)

## Verdict on the suspected dead seam

The suspicion in the prompt — that `elevatorSettlementCents` and
`gradeDiscountFromPriceCents` are published calculators the live
`buildSettlementTicket`/`settle_elevator` path never calls, so defects and
dockage never reach cash — **does not hold**. On the live `settle_elevator`
path:

- `buildSettlementTicket` is called (`logistics.ts:2128`) with the real lot's
  paid quantity, drying charge, grade haircut, cracked dockage, inspection
  dockage and queue cost.
- `gradeDiscountFromPriceCents` is the exact source of the `grade_discount`
  line (`logistics.ts:2027`).
- `inspectionDefectReveal` runs before grading, downgrades the grade and its
  dockage reaches cash (`logistics.ts:1860`, `2096-2122`).
- `elevatorSettlementCents(inputObject)` returns exactly the live ticket net
  and the cash delta (438,912 c in the probe).
- The ticket is reconciled to the posted cash before persistence
  (`settlementCashReconciliation`, `logistics.ts:2137`).

The real defects are **orientation** (the grain lot and defect flags are
trimmed out of the observation) and **season reachability** (no harvest lot by
day 365), plus dead adjacent helpers and an overstated matrix preview.

## Severity-ranked findings

| Id | Severity | Finding | Evidence | Fix |
|---|---|---|---|---|
| F-01 | High | `get_observation` never shows a real grain lot in `sales.saleableLots`: the 4 default non-grain lots fill `SALES_SLICE_LIMIT=4` before the lot and the 900-char budget then trims the slice to one row (`L-001`). `buyerTerms` and `buyerStanding` are pruned too. | `run/probe-elevator-loop.ts` `orientation`: `probeInBudgeted:false`, `probeInUnbudgeted:false`, `unbudgetedLotIds:["L-001".."L-004"]`; `SALES_SLICE_LIMIT` / `SALES_SLICE_CHAR_BUDGET` at `observe-views-slices.ts:109,117`. | Filter `buildSalesObservationSlices` to settlement-quoted grain lots (or sort grain ahead of byproducts) before slicing; make the budget keep the most valuable row and keep `buyerTerms`/`buyerStanding`; add `crackedGrainPct`/`dockagePct`/`inspectionRecommended` to `grainStorageView` lot rows. |
| F-02 | High | A plain 365-day seed-1 season does not produce a harvest lot, so the elevator ticket loop is unreachable from a fresh start. | `run/probe-season.output.txt`: `plant:OK@110`, `harvest:QUEUED@239`, `harvest-activate:OK@239`, then `harvestWorkOrders:[{id:"WO-002",status:"queued",progressPct:0}]` at day 365; `cornLotsRemaining:[]`, `settlements:[]`, `cashCents:1758323`, `navTotal:5044951`, `buyerStandingAfter.score:50`. | Fix the harvest work-order completion (same blocker recorded by the sibling spot-sale audit); a ticket loop cannot be exercised from a live season until the combine order produces a lot. |
| F-03 | Medium | `binMixingDockageCents` and the `mixingDockageCents` ticket line are dead: `settle_elevator` never calls the helper, yet `elevatorDockagePreview` advertises a `binMixingDockagePct`. Bin mixing still changes cash via the grade ladder. | `settle_elevator` calls `binGradeAfterMixing` (`logistics.ts:1871`) but never sets `mixingDockageCents` (`logistics.ts:2120`); `binMixingDockageCents` has zero callers in `src/` (only `elevator.ts` and a comment in `observe-views-slices.ts:740`). Probe `binMixing`: grade `sample`, cash 391,000. | Wire `binMixingDockageCents` into `settle_elevator` and `buildSettlementTicket` (post as an adjustment like cracked/inspection dockage), or delete the helper and drop `binMixingDockagePct` from the preview. |
| F-04 | Medium | `get_elevator_matrix` overstates the settlement for a graded lot: read-only `settlementCents` 463,000 vs live 447,790 (`coop_contract`), a 15,210 c gap. | `run/probe-matrix.output.txt`: `matrixMinusLiveCents: 15210`; `get_elevator_matrix` builds its ticket from `chosen.discountCents` at `logistics.ts:946-951` instead of `settledLotPriceCents`/`gradeDiscountFromPriceCents`. | Make `get_elevator_matrix` price through `settledLotPriceCents` + `gradeDiscountFromPriceCents` (and, where seeded, `inspectionDefectReveal`) so the preview reconciles to `settle_elevator`. |
| F-05 | Medium | Published helpers with zero live callers: `binMixingDockageCents`, `ticketGradeDiscountCents`, `storageCarryVsSpot`, `elevatorSettlementWithReputation`, `applyReputationTermsToSettlement`, `elevatorSettlementCents` (legacy 4-arg form), `handlingFeeCents`, `absoluteCropDay`. | `rg` over `src/farmbench/` (outside `elevator.ts`): 0 live callers for each; `src/farmbench/validity/authority-map.ts:39-43` explicitly calls `elevatorSettlementCents` a "legacy published calculator with no internal caller". | Either wire each helper onto the path its doc claims (e.g. `binMixingDockageCents` on the ticket), or move it behind the public API with a clear "advisory/legacy" tag and stop documenting it as part of live settlement. |
| F-06 | Medium | `gradeDiscountTableCents` (`elevator.ts:290`, alias `gradeDiscountCents`) returns a **rate** (0.02), not cents. | Probe `gradeDiscount`: `tableHelperReturn: 0.02`, `publishedHelperCents: 9200`. | Rename to `gradeDiscountTableRate` (or return cents) and update the barrel/`quotes.ts:431` call site. |
| F-07 | Low | `settle_elevator` accepts an unknown `dest` and settles anyway at the raw quote; no buyer validation. | `probe-elevator.ts` `UNKNOWN_DEST`: `dest:"not-a-real-buyer"` → `OK`, cashDelta 460,000. | Validate `dest` against `rankHaulDestinations`/buyer alternatives and return `VALIDATION_ERROR` with the available buyer ids. |
| F-08 | Low | `get_elevator_matrix` input schema rejects `cropId`/`productId`/`crop_id` with `VALIDATION_ERROR` although the tool description advertises "a lot or crop/quantity". | Probe `MATRIX_ARGS` (in `probe-elevator.ts`): `cropId`, `productId`, `crop_id` all `VALIDATION_ERROR`. | Add the documented aliases to `getElevatorMatrix.inputSchema.properties`. |
| F-09 | Low | The legacy numeric `elevatorSettlementCents(qty, price, discount, drying)` disagrees with live settlement when shrink is in play (438,924 vs 438,912 on the wet baseline; 447,415.5 vs 447,790 on the graded lot) because it ignores moisture shrink. | `run/probe-matrix.output.txt` `legacyNumeric.drift: -374.5`; `probe-elevator.ts` `HELPER_VS_TICKET` `legacyVsLive: 12`. | Restrict the public symbol to the `SettlementTicketInput` object form; keep the numeric form internal/legacy. |
| F-10 | Low | `settle_elevator` *ignores* caller-supplied prices instead of rejecting them with an error: `priceCentsPerBu` → OK at engine quote with `ignoredArgs`, whereas `sell_spot` returns `INVALID_SALE / CALLER_PRICING_IGNORED`. The engine quote is still used, so there is no mint. | `probe-elevator-loop.ts` `callerPrice`: `code:"OK"`, `price:460`, `ignoredArgs:["priceCentsPerBu","basisCentsPerBu","premiumCentsPerBu"]`. | Return `VALIDATION_ERROR` / `CALLER_PRICING_IGNORED` when a price alias is supplied, mirroring `sell_spot` (or document `ignoredArgs` as the contract). |
| F-11 | Info | `settle_elevator` is a registry `ToolDefinition`, not an exported JS function symbol. | `listTools()` includes `settle_elevator`; `invokeTool` works. | No fix: this is the normal tool pattern (the earlier "not exported" row was a false positive). |

## What passed

- **Inspection** (`02-inspection.md`): seeded reveal downgrades US No. 1 → US
  No. 2 and deducts 9,076 c dockage; cash falls 17,066 c vs the control.
- **Grade discount** (`04-grade-discount.md`): helper 9,200 c == ticket line
  9,200 c (and 9,076 == 9,076 on the wet baseline).
- **Ticket build** (`05-ticket-build.md`): `buildSettlementTicket` is called
  with the real lot; `settlementCents == ticketNetCents == ticketLineSum ==
  cashDelta == 438,912`.
- **Settlement cents** (`06-settlement-cents.md`): object-form
  `elevatorSettlementCents == cashDelta == 438,912`; haul-to-settle loop
  342,231 == 342,231.
- **Tool wiring** (`07-tool-wiring.md`): `settle_elevator` is exposed via
  `listTools()`, `invokeTool` returns `OK`, and state mutations (lot consumed,
  ledger posted, `state.elevator.settlements` written, reputation 50 → 52)
  are real.
- **Caller price rejection** (`probe-elevator-loop.ts` `callerPrice`): a
  `priceCentsPerBu: 99_999` call settles at 460 c/bu and echoes
  `ignoredArgs: ["priceCentsPerBu","basisCentsPerBu","premiumCentsPerBu"]`.
- **Buyer standing**: settling a lot moves the elevator counterparty score
  50 → 52 (`reputation.lastReason: "sale settled"`); NAV falls by 61,088 c
  (cash 438,912 in, 500,000 book value out) — no value minted.

## Regression scenarios required

Each finding needs a positive and a negative regression scenario in the source
test suite. Minimum set:

1. A grain lot with a later id than the four default lots must appear in
   `get_observation().sales.saleableLots` (positive) and the slice must never
   silently drop all grain lots (negative).
2. A lot with a moisture spread > 2 pts must show either a `bin_mixing_dockage`
   ticket line or a `binGradeAfterMixing` downgrade, and the two must agree
   (positive); a spread ≤ 2 must leave grade and price unchanged (negative).
3. `get_elevator_matrix` `settlementCents` must equal `settle_elevator`
   `settlementCents` for the same lot/destination (positive); a caller
   `priceCentsPerBu` must not change either (negative).
4. `settle_elevator` with an unknown `dest` must fail without posting cash
   (positive rejection); a known `dest` must settle (negative of the rejection).

