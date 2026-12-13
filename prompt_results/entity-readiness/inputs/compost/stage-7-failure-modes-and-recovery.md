# Stage 7: Failure modes and recovery

Entity `compost`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Failure | Rejection | Specific? | Non-destructive? | Recovery |
|---|---|---|---|---|
| Unknown field | `UNKNOWN_FIELD` (`src/farmbench/engine/soil-amendments.ts:232-234`) | Yes | Yes | Correct id |
| Unknown product | `UNKNOWN_PRODUCT` (`:238-245`; tool `src/farmbench/tools/registry/soil-amendments.ts:60-62`) | Yes | Yes | Published amendment id |
| Out of window | `OUT_OF_WINDOW` (`:235-237`) | Name yes, but unregistered (C-1) | Yes | Apply in a vegetative stage |
| Record cap | `RECORD_CAP_EXCEEDED` (`:246-249`) | Yes | Yes | None once six records exist (C-2) |
| Insufficient cash | `INSUFFICIENT_FUNDS` (`:296-300`) | Yes | Yes | Cash or credit |
| Missing inventory | `MISSING_INVENTORY` (`:290-292`) | Unregistered and currently unreachable (the tool passes no `requireInventory`) (C-4) | Yes | n/a |
| Duplicate | Same-day repeat returns `OK` cost 0 (`:250-262`); later repeats stack with a waste penalty at the third active record (`:263-275`) | Yes | Yes | Wait for expiry |

## Trace

- Public tool: `apply_soil_amendment` (`src/farmbench/tools/registry/soil-amendments.ts:46`).
- Handler: `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:221`).
- Persisted state/invariants: no mutation on rejection; record fields bounded at write (`:301-317`).
- Observation: structured `data` on the result; `get_amendment_status`.

## Findings

- **C-1 (High):** `OUT_OF_WINDOW` is unregistered → the dispatcher returns `HARNESS_ERROR` (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **C-2 (Medium):** no pruning, so the record cap is permanent.
- **C-4 (Low):** `MISSING_INVENTORY` is also unregistered (`src/farmbench/tools/tool-codes.ts`); it is latent today because the tool never sets `requireInventory`, but a future caller would produce a harness error.
- **C-5 (Low):** partial inventory falls back to a full cash charge instead of consuming what exists (`src/farmbench/engine/soil-amendments.ts:279-300`).

## Stage verdict

**Partial.** Most rejections are specific and non-destructive, but the window code is a harness error and the record cap has no recovery.
