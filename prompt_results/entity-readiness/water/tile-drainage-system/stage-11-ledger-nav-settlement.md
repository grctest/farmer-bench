# Stage 11 — Ledger, NAV and settlement

**Verdict: partially functional — one silent no-op (TD-03)** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `irrigate_field`, `repair_tile`, `install_tile`, `manage_water_ops`, `winterise_irrigation` |
| Reachable | PASS | cash/capacity/right gates at handler and completion |
| Executed | PASS | `applyIrrigateCompletion` posts integer energy cents once; `repair_tile` posts 8% once |
| Effective | PASS | denied irrigation posts no cash; capacity clamp is disclosed (`IRRIGATION_CAPACITY_CLAMPED`) |
| Observable/recoverable | FAIL (TD-03) | `ensureFieldWater === undefined` returns state unchanged with no notice or work-order flag |
| Settled/durable | PASS | ledger + NAV `waterRightCapitalCents`; invariants at boundary |
| Repeatable | PASS | idempotent notice ids and single postings |

**Trace:** work order → `applyIrrigateCompletion` → volume/energy/setback/uniformity → `postLedgerEntry` → `buildObservation`; the unresolved-right branch is the only silent exit. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — TD-05 advisory aliases not callable by settlement**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
