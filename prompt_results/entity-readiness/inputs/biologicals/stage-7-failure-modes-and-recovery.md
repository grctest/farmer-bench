# Stage 7: Failure modes and recovery

Entities `mycorrhizal_inoculant` / `seed_treatment`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Failure | Rejection | Specific? | Non-destructive? | Recovery |
|---|---|---|---|---|
| Unknown field | `UNKNOWN_FIELD` (`src/farmbench/engine/soil-amendments.ts:232-234`) | Yes | Yes | Correct id |
| Unknown product | `UNKNOWN_PRODUCT` (`:238-245`) | Yes | Yes | Published amendment id |
| Out of window | `OUT_OF_WINDOW` (`:235-237`) | Name yes, but unregistered (BIO-1) | Yes | Apply in a vegetative stage |
| Record cap | `RECORD_CAP_EXCEEDED` (`:246-249`) | Yes | Yes | None once six records exist (BIO-3) |
| Insufficient cash | `INSUFFICIENT_FUNDS` (`:296-300`) | Yes | Yes | Cash or credit |
| Missing inventory | `MISSING_INVENTORY` (`:290-292`) | Unregistered and unreachable today (BIO-6) | Yes | n/a |
| Duplicate | Same-day repeat `OK` cost 0 (`:250-262`); later repeats stack with a waste penalty at the third active record (`:263-275`) | Yes | Yes | Wait for expiry |
| Treated-seed planting past cap | No rejection: appends a seventh record (`:439-475`) → invariant throws (`src/farmbench/engine/state/invariants-extra.ts:497-500`) | No (BIO-2) | No | None |

## Trace

- Public tools: `apply_soil_amendment`, planting tools.
- Handlers: `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:221`), `recordPrepaidAmendment` (`:439`).
- Persisted state/invariants: no mutation on rejection; record fields validated by `src/farmbench/engine/state/invariants-extra.ts:497-511`.
- Observation: structured `data`; `get_amendment_status`.

## Findings

- **BIO-1 (High):** `OUT_OF_WINDOW` is unregistered → `HARNESS_ERROR`.
- **BIO-2 (High):** the prepaid path has no cap check, so a legal planting can fail the invariant.
- **BIO-3 (Medium):** no pruning, so the cap is permanent.
- **BIO-6 (Low):** `MISSING_INVENTORY` is unregistered (latent).

## Stage verdict

**Partial.** Most rejections are clean, but one path is a harness error and another corrupts the state contract.
