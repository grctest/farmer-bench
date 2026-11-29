# Stage 3 — Drying authority

Verifies drying charges fuel/time once and writes a bounded moisture reduction from persisted state.

| Claim | Evidence | Class |
|---|---|---|
| Dry tool exposed | `tools/registry/storage.ts:700-838` uses `dryGrainLot` for full and partial-capacity dries | source-verified |
| Bounded moisture + dry-matter conservation | `engine/drying.ts#dryGrainLot:436-490` calls `#estimateDrying:132`, sets `moisturePct` to target and recomputes quantity/value | source-verified |
| Grade rewritten from persisted lot | `:476-482` calls `grainGradeAfterDrying(lot.grade, target, …)` | source-verified |
| Fuel single authority | `dryerFuelGallonsPerBuPerPoint` / calibrated band reported at `storage.ts:825` | source-verified |
| Second pass cannot double-charge | `estimateDrying:145-178` returns zero cost, zero fuel and zero hours when `moisturePct <= targetMoisturePct` | source-verified |
| Ledger effect once | `dryingFeePaidCents` accumulates only when a real reduction occurs (`dryGrainLot:465-470`) | source-verified |

**Trace:** `dry_grain` → `dryGrainLot` → lot moisture/grade/quantity + `dryingFeePaidCents` → cash/fuel debit.
**Verdict:** PASS.
