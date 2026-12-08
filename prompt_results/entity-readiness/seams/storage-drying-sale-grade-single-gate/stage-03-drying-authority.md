# Stage 3 — Drying authority

`dryGrainLot` charges dryer fuel and time once and writes a bounded moisture
reduction.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Engine | `dryGrainLot(lot, targetMoisturePct, rateCentsPerBu, tempC?)` | source-verified `src/farmbench/engine/drying.ts:450-499` |
| Dry matter | conserves mass, shrink from `estimateDrying` | source-verified `drying.ts:472-490` |
| Moisture write | `moisturePct: estimate.targetMoisturePct` (bounded target) | source-verified `drying.ts:489` |
| Cost | `estimate.dryingCostCents` from points removed × bu × rate | source-verified `drying.ts:472-485` |
| Fee stamp | accumulates `dryingFeePaidCents` on the lot | source-verified `drying.ts:480-498` |
| Handler | storage tool dries whole or partial lot | source-verified `src/farmbench/tools/registry/storage.ts:950-1045`, `:1076-1119` |
| Cash/ledger | posts `dried.costCents` (storage debit / cash credit) and fuel cost once | source-verified `storage.ts:1011-1033`, `:114-1176` |
| Fuel gate | `NO_DRYER_FUEL` when persisted fuel insufficient | source-verified `storage.ts:983-997`, `:1086-1100` |
| Funds gate | `INSUFFICIENT_FUNDS` before posting | source-verified `storage.ts:1001-1010` |
| Ornamental guard | bushel-only lots only | source-verified `drying.ts:463-469` |

## Trace

The storage dryer handler derives the plan from the persisted dryer and lot
(`storage.ts:900-904`), computes the dried lot (`:950`), re-derives quantity and
grade (`:955-967`), checks fuel and cash (`:983-1010`), posts storage and fuel
ledger entries (`:1011-1033`), replaces the lot and debits cash
(`:1034-1045`). The overflow path dries only accepted bushels and leaves the
remainder at original moisture (`:1072-1119`).

## Gates

- Exposed: **pass** (dryer tools provider-visible; caller rate/temp keys ignored).
- Reachable: **pass** (needs wet lot, dryer, fuel, cash).
- Executed: **pass** (one charge per pass; moisture rewritten).
- Effective: **pass** (target moisture is the persisted dryer/profile target).
- Repeatable: **pass with caveat** — a second pass to the same target removes
  zero points and costs zero; the accumulated `dryingFeePaidCents` is credited
  against the elevator drying fee at `logistics.ts:1601-1618` (enhancement pass:
  F2 was invalidated - the stamp has a live reader).
- Cash write: **low-risk drift** see F3.
