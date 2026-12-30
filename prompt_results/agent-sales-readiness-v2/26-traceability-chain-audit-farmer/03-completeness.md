# Stage 3 — Completeness

## Scope

Trace `traceabilityComplete`; does an incomplete chain change buyer acceptance
or price?

## Two different "traceable" authorities

There are **two unrelated completeness checks** in the tree:

1. **Lot lineage** — `src/farmbench/engine/food-safety.ts#traceabilityComplete`
   (line 463). Returns true when the lot has a stable id/productId and any
   origin field: `seedLotId`, `processedFromLotId`, `seedLot`,
   `harvestReport`, a string `origin`, or `origin.herdId`.
2. **Farm-level lifecycle audit** — `src/farmbench/engine/chain-audit.ts#chainAuditReport`
   (line 45) + `chainAuditTraceable` (line 98). `traceable` is true only when
   `summary.complete === summary.total` across **all 31 duties** in
   `LIFECYCLE_CHAINS` (`crop-season` 7, `dairy-day` 4, `apiary-season` 4,
   `livestock-herd` 10, `value-added` 6).

## Where `traceabilityComplete` gates a sale

| Path | File / symbol | Behaviour |
|---|---|---|
| Livestock/eggs/honey sales | `src/farmbench/tools/livestock/registry-livestock-sales.ts:850–862` | Any saleable lot without lineage on a `residueTestRequired` product is refused `TRACEABILITY_INCOMPLETE` before a residue draw |
| Spot crop sale | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:423–441` | Calls `lotConsumptionBlock(..., { requireTraceability: residueTestRequired(lot.productId) })`; grain is exempt |
| Lab screen / status reads | `food-safety-residue-lab.ts:280`, `quotes.ts:679`, `w3-read-tools.ts:456`, `observe-views.ts:1818` | Report lineage; `residueTestOutcome` applies the 20% foreign-matter risk when untraceable |
| Processed goods | `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock` (line 495) | Refuses `processed_*` without lineage |
| Value-added output | `src/farmbench/engine/value-added-processing.ts:685` | Requires `sourceLotId` and a traceable source lot |

Real harvested crop lots always carry `harvestReport` (see
`crop-completion-harvest.ts`, `harvestToInventory`), so grain lots are traceable
by construction; the gate bites on raw animal/egg/honey lots and fabricated or
legacy inventory.

## Where the farm-level `chainAuditReport.traceable` gates anything

Only two live readers require the farm-level boolean:

1. `src/farmbench/engine/community.ts#neighbourSaleBlock:385` — for
   `honey_extracted` on `deliver_to_coop`, `trade_with_neighbour` and `donate`.
2. `src/farmbench/engine/verification.ts#verificationFieldsFor:899` —
   `auditReady` requires `report.traceable`, which feeds
   `cleanAuditCreditCents` (5,000c) and the clean-audit ledger posting.

## Why `chainAuditReport.traceable` is unreachable

`chain-audit.ts#dutyEvidenceFor` only accepts a completed work order whose
`operation` matches the duty id or one of the duty's tool names, plus
`valueAddedProductionEvidence` for `value-added/cleanout`.

Cross-referencing `WORK_ORDER_OPERATIONS`
(`src/farmbench/engine/scheduler/work-orders.ts:71–104`) with the 31 duty ids:

| Duty | Evidence producer | Reachable? |
|---|---|---|
| `crop-season/plant`, `fertilize`, `spray`, `harvest` | completed work order of same operation | yes |
| `crop-season/dry-store` | completed WO operation `store_grain` (in `toolNames`) | yes |
| `crop-season/soil-test`, `sell` | none | **no** |
| all 4 `dairy-day` duties | none (`milking` ≠ `milk`; tool names are not work-order ops) | **no** |
| all 4 `apiary-season` duties | none | **no** |
| all 10 `livestock-herd` duties | none | **no** |
| `value-added/cleanout` | `valueAddedProductionEvidence` | yes |
| `value-added/label`, `traceability`, `withdrawal`, `sell`, `expired_disposal` | none | **no** |

25 of 31 duties have no evidence producer, so `complete === total` can never be
satisfied.

## Fixed-seed evidence (`--seed 1`)

Probe `run/probe-sale-and-residue.ts#AUDIT_CREDIT_REACHABILITY` records all 31
duties through the public `record_chain_audit` tool (each with the duty's first
tool name). Observed:

```json
{"calls":31,"summary":{"complete":0,"missing":31,"waived":0,"total":31},
 "traceable":false,
 "verification":{"chainDutiesComplete":0,"chainDutiesTotal":31,"auditReady":false},
 "cleanAuditCreditCents":0}
```

Every claimed completion was downgraded to `missing` because no state evidence
backed it. The probe `AUDIT_WITH_EVIDENCE` shows that a single genuine plant
work order yields `complete:1` but still `traceable:false` (30 missing).

## Verdict

**Lot-level completeness is real and gates residue-tested sales. Farm-level
chain completeness is a permanent false and therefore the honey gate and
clean-audit credit are unreachable.**

See finding F1 in [findings-and-fixes.md](findings-and-fixes.md).

