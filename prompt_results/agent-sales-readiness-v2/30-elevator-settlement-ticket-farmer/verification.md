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

