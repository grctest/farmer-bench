# Stage 11 — Failure modes and recovery

## Question

Force every guard (insufficient cash/capacity, wrong crop, caller-forged grade/price,
warm/skipped cool, bouquet without input bunches, over-capacity batch, failed line, stale
shelf life, rejected cull sale) and confirm each refusal is specific and non-destructive
with a disclosed next enabling tool, and no path mints cash, duplicates a batch, upgrades a
cull or strands bunches.

## Evidence matrix

| Forced guard | Where | Code | Destructive? | Next enabling tool |
|---|---|---|---|---|
| Build without cash | `postharvest.ts#buildPostharvestLine` | `INSUFFICIENT_FUNDS` | no — before ledger | — |
| Repeat kind | `buildPostharvestLine` | `ALREADY_INSTALLED` | no | — |
| Wrong crop | `processHarvestLot` (`:583`) | `NON_ORNAMENTAL_LOT` | no | — |
| Over-capacity / partial | `processHarvestLot` (`:610`) | `CAPACITY_EXCEEDED` (leaves raw lot intact) | no | — |
| Broken line | `processHarvestLot` (`:520`) | `STRUCTURE_FAILED` | no | `repair_structure` implied |
| Re-grade | `processHarvestLot` (`:567`) | `ALREADY_GRADED` | no | — |
| Lien / crop share | `processHarvestLot` | `SALE_REQUIRES_LIEN_RELEASE` / `PRECONDITION_FAILED` | no | `settle_crop_share` |
| Caller grade/price | handler arg reads | none read; ignored/echoed | n/a | — |
| Warm / skipped cool | `sell_direct` / `settleFloristDemand` | `COOLING_REQUIRED` | no | `manage_storage action=hold_flowers` / `build_structure` / `repair_structure` |
| Bouquet without input | `processValueAddedBatch` | `UNKNOWN_ID` / `INSUFFICIENT_FUNDS` / `NO_PROVENANCE` | no — before mutation | — |
| Bouquet from cull | `process_value_added_batch` handler → `disposeRefusedLotForProcessing` | `QUALITY_REFUSED` (disposes the lot at a posted cost) | **yes** (by design for cull) | — |
| Cull at florist outlet | `sell_direct` `gradeAccepted` | `UNACCEPTED_GRADE` → paid disposal | **yes** (paid disposal of cull) | — |
| Stale graded lot | `gradedLotSaleGate` / `gradedLotExpired` | `EXPIRED_PRODUCT` | no | `dispose_expired_finished_good` |
| Failed finished good | `finishedGoodSaleGate` | `EXPIRED_PRODUCT`/`TRACEABILITY_INCOMPLETE`/`WITHDRAWAL_ACTIVE` | no | disposal / food-safety status |
| Bench on cull | `processHarvestLot` | **no guard** | — | FG-02 |
| Retry of bench | `processHarvestLot` | **no idempotency** — re-runs | — | FG-06 |
| Insufficient cash for bench pass | `processHarvestLot` (`:628`) | `INSUFFICIENT_FUNDS` | no | — |

## Trace

- Guards are evaluated in a safe order: the handler validates the line before any disposal;
  `processHarvestLot` validates condition, lot, lien, crop, unit and capacity before charging
  or consuming; `processValueAddedBatch` validates expiry, holds, residue, lien, unsound
  grade, product and cash before mutating.
- No path mints cash: the bench's premium is balanced by a matching `inventory`/`other_income`
  entry; a sale moves cash once; a cull disposal costs cash and removes the lot.
- Weaknesses: the bench accepts cull and mints a 15 % premium (FG-02); retry re-runs
  (FG-06); a cull lot offered to `florist_direct` is disposed (not merely refused), which is
  destructive but by design.

## Status

- **Outcome: partially functional** — most refusals are specific and non-destructive with a
  disclosed next tool; the bench's cull acceptance (FG-02) and missing idempotency (FG-06)
  remain.
- Evidence class: `source-verified` only; runtime unprobed.

