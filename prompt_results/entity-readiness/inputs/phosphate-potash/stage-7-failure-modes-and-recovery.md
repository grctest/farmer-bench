# Stage 7: Failure modes and recovery

Entities `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Failure | Rejection | Specific? | Non-destructive? | Recovery |
|---|---|---|---|---|
| Insufficient inventory | `INSUFFICIENT_INVENTORY` with requested/reserved/available lb (`src/farmbench/tools/registry-work-orders.ts:1603-1629`) | Yes | Yes — input state returned | `order_input` |
| Insufficient cash | `INSUFFICIENT_FUNDS` / `COD_REQUIRED` (`src/farmbench/engine/input-market.ts:839-848`) | Yes | Yes | Credit or smaller order |
| Wrong product/unit | `VALIDATION_ERROR` naming `productId`/`rate_lb_ac` (`src/farmbench/tools/registry-work-orders.ts:1232-1298`) | Yes | Yes | Use a catalog fertilizer priced per lb |
| Rate above cap | `RATE_ABOVE_MAX` at 300 lb/ac for P₂O₅/K₂O (`src/farmbench/tools/registry-work-orders.ts:1304-1320`; `src/farmbench/engine/nutrient-timing.ts:458-475`) | Yes, but the code is unregistered (PK-10) | Yes | Lower the rate |
| Caller-forged price | Ignored and echoed (`src/farmbench/tools/registry-work-orders.ts:1196-1214`) | Yes | Yes | n/a |
| Out-of-window | No P/K stage window exists; the general phase gate applies (`src/farmbench/tools/registry/field-work.ts:591`) | n/a | n/a | n/a |
| Duplicate application | **No guard** (`src/farmbench/tools/registry-work-orders.ts:1190-1674`; only reservation at `:1603-1629`) | n/a | n/a | Manual `get_work_orders` inspection |

All rejection paths return the unchanged `FarmState`; the dispatcher commits a replacement state only on success (`src/farmbench/runner/dispatcher.ts#invokeToolCore`).

## Trace

- Public tools: `fertilise_field`, `order_input`, `get_work_orders`.
- Handler: `createFertilizerWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1190`).
- Persisted state/invariants: no mutation on rejection; open-order reservations checked by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:940-967`).
- Observation: structured `data` on the result; open proposals in `get_work_orders`.

## Findings

- **PK-10 (High):** `RATE_ABOVE_MAX` is not in the registered result-code union (`src/farmbench/tools/tool-codes.ts`), so the dispatcher returns `HARNESS_ERROR` (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **PK-5 (Low):** no duplicate-application guard and no P/K stage window. A retried identical call creates a second real application bounded only by inventory (`src/farmbench/tools/registry-work-orders.ts:1190-1674, 1603-1629`); P/K have no `TOP_DRESS_CUTOFF` analogue (`src/farmbench/engine/nutrient-timing.ts:269-293` covers N only).
- **PK-8 (Low):** the P/K caps exist and are enforced but are not published to the agent in any schema or observation field (`src/farmbench/engine/nutrient-timing.ts:458-475`; `src/farmbench/tools/registry-work-orders.ts:1304-1320`) — same F-I2 caveat as the N audit.
- **PK-9 (Low):** `fertilise_field`'s provider schema is generated from the common fallback key set (`src/farmbench/tools/registry/schema-extras.ts:20-46`; `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`), advertising keys the handler never reads (F-I4).

## Stage verdict

**Partial.** Rejections are specific, non-destructive and recoverable; duplicates are unguarded and the caps are unpublished.
