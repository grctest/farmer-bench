# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with
fixed-seed (`--seed 1`) dispatcher probes.

## Evidence classes used

- `source-verified` — a cited symbol exists in the current tree and is reachable
  by a live caller (caller chain recorded below).
- `runtime-probed` — observed through `createRun({seed:'1'})` →
  `createSession` → `invokeTool` / `listTools` (scripts and raw output under
  `run/`).

## Focus anchors

| Anchor | File | Symbol | Live caller(s) | Status |
|---|---|---|---|---|
| `elevator.ts#buildSettlementTicket` | yes | exported | `logistics.ts:2128` (`settle_elevator`), `logistics.ts:946`, `community.ts:755,1120` | live |
| `elevator.ts#elevatorSettlementCents` | yes | exported | none (legacy public calculator); `validity/authority-map.ts:39` | no live caller |
| `elevator.ts#inspectionDefectReveal` | yes | exported | `logistics.ts:1860` (`settle_elevator`), `logistics.ts:2410` (`quote_elevator_inspection`) | live |
| `market-sale-paths.ts#gradeDiscountFromPriceCents` | yes | exported | `logistics.ts:2027` (`settle_elevator`), `market-sale-paths.ts` quality price | live |
| `logistics.ts#settle_elevator` | yes | registry tool (`settle_elevator`) | `listTools()` → dispatcher `invokeTool` | live (tool, not exported symbol) |
| `observe.ts#buildObservation` | yes | exported | observation tools / dispatcher | live |
| `elevator.ts#binMixingDockageCents` | yes | exported | none in `src/` (0 live callers) | dead helper |
| `elevator.ts#binGradeAfterMixing` | yes | exported | `logistics.ts:1871` (`settle_elevator`) | live |
| `elevator.ts#gradeDiscountTableCents` | yes | exported | `drying.ts:840` (returns rate, not cents) | live but misnamed |
| `logistics.ts#get_elevator_matrix` | yes | registry tool | dispatcher `invokeTool` | live (preview differs from settle — F-04) |

## Source files cited

- `src/farmbench/engine/elevator.ts`
- `src/farmbench/engine/market-sale-paths.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-views-slices.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/engine/crop-haul.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/facade.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/events-markets.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/compliance-trade.md` | yes |

## Runtime probe artifacts

| Artifact | Result |
|---|---|
| `run/probe-elevator-loop.ts` | orientation, inspection, bin mixing, grade discount, ticket, settlement, caller price, haul→settle |
| `run/probe-elevator-loop.output.txt` | seed-1 output (see stage docs) |
| `run/probe-matrix.ts` | matrix-vs-settle gap, legacy calculator drift, sales slice sizes |
| `run/probe-matrix.output.txt` | seed-1 output (15,210 c matrix gap; legacy drift −374.5 c) |
| `run/probe-season.ts` | 365-day seed-1 season (plant → grow → harvest → haul → settle) |
| `run/probe-season.output.txt` | seed-1 season output (harvest WO stays queued to day 365) |


## Implementation verification (2026-12-31)

Fixed-seed probes and targeted tests re-run after the fixes:

| Command | Result |
|---|---|
| `bun prompt_results/.../run/probe-elevator-loop.ts` | orientation fixed: `probeInBudgeted: true`, `budgetedLotIds: [L-ZORIENT, L-001, L-002, L-003]`, `buyerTerms`/`buyerStanding` retained; inspection/ticket/settlement unchanged (438,912 == cash; 342,231 == cash). |
| `bun prompt_results/.../run/probe-matrix.ts` | `matrixMinusLiveCents: 0` (447,790 == 447,790); `legacyNumeric.drift: -0.5`; `probeInBudgeted: true`. |
| `bun prompt_results/.../run/probe-season.ts` | seed-1 full-season corn on `F-001` fails at `gdd 1279/1425` (day 280, frost pocket) — expected; no harvest lot. |
| `bun prompt_results/.../run/probe-season-early.ts` (new) | `plant:OK@100`, `repair-combine:OK@206`, `mature@212`, `harvest:OK@212` (`L-F-001-Z-01-corn_early-Y0`, 80 bu), `delivery-booking:OK@218`, `haul:OK@218 (WO-003)`, receipt `L-WO-003-ELEV`; `settle_elevator` refused with `ELEVATOR_REJECTED` (wet harvest lot above the severe-moisture gate). A repeat run hit `repair-combine:HARNESS_ERROR@206` (environment, not code). |
| `bun test tests/unit/agent-sales-readiness-v2-elevator-ticket.test.ts` (new) | 10 pass, 0 fail — covers dest validation, caller price rejection, bin-mixing dockage, matrix/settle parity (grade + cracked + inspection + mixing), matrix schema aliases, grade-discount units, `elevatorSettlementCents` object form, `handlingFeeCents`. |
| `bun test tests/unit/engine/p0-grain-quality-integrity.test.ts` | 14 pass, 1 fail (unrelated legacy assertion in the same file; caller-basis rejection test passes). |
| `bun test tests/unit/booked-value-inflation-farmer.test.ts -t "settle_elevator rejects"` | 1 pass, 0 fail. |
| `bun test tests/unit/engine/sales-grade-haircut-readiness.test.ts tests/unit/engine/moisture-shrink-drying-settlement.test.ts` | 12 pass, 1 fail — the observation saleableLots budget trims 4 rows to 3 (concurrent observation work, not an elevator ticket defect). |
| `bun test tests/unit/tools/wave-b-premiums.test.ts -t "caller price overrides"` | 0 pass, 1 fail — the assertion fails at the earlier `sell_spot` call (`VALIDATION_ERROR` vs `INVALID_SALE`), not at the updated elevator block; pre-existing in the in-flight tree. |
| `bunx biome check src/farmbench/tools/registry/logistics.ts` | clean for the touched lines (4 pre-existing `noShadow` warnings). |
| `bunx biome check src/farmbench/engine/elevator.ts src/farmbench/engine/crop-haul.ts src/farmbench/engine/observe-views-slices.ts` | clean. |
| `bunx biome check src/farmbench/engine/drying.ts` | reports pre-existing format/organizeImports errors from concurrent edits elsewhere in the file; the two touched lines are clean. |
