# Findings and fixes: `lime`

Counts: **Critical 0 · High 1 · Medium 3 · Low 4**.
All findings are source-verified. Runtime behaviour is **not re-probed** (no probe authorized).

| ID | Severity | Title |
|---|---|---|
| L-1 | Medium | Surface-then-incorporate does not reach the claimed full pH credit |
| L-2 | Medium | Lime orders reserve no inventory; no duplicate guard |
| L-3 | Low | Ton unit is undefined (metric tonne vs short ton) |
| L-4 | Low | Lime can lower pH between 6.8 and 7 |
| L-5 | Low | No pH or stale-lime alert |
| L-6 | Medium | Economics not evidenced |
| L-7 | Low | `apply_lime` fallback schema over-advertises keys |
| L-8 | High | `LIME_AGRONOMIC_WINDOW_CLOSED` rejection is an unregistered code → HARNESS_ERROR |

## L-1 (Medium) Surface-then-incorporate does not reach the claimed full pH credit

- **Evidence:** surface credit `applyLime(soil, rate × treatedShare × 0.3)` (`src/farmbench/engine/crop-operations.ts:753-761`); tillage later adds `(6.8 − pH) × 0.2` (`:1947-1959, 2019-2025`); status comments claim full credit at incorporation (`:746-748`; `src/farmbench/engine/state/foundation-seams.ts:36`).
- **Why it matters:** at 2 t/ac the total correction is ≈ 44 %, not 100 %. An agent that buys the full rate, spreads it, then tills still ends the year below the pH it paid for.
- **Exact fix:** in the `till` incorporation branch (`src/farmbench/engine/scheduler/zone-commit.ts:124-130` and `src/farmbench/engine/crop-operations.ts:1947-1959`), apply the remaining correction `applyLime` would have given for the original rate (persist the original `tonsPerAcre` and acres on `field.lime`), instead of a flat 0.2 gap step.
- **Positive regression:** 2 t/ac surface then till → final pH equals a 2 t/ac incorporated pass.
- **Negative regression:** no till → pH equals the 30 % surface credit.

## L-2 (Medium) Lime orders reserve no inventory; no duplicate guard

- **Evidence:** `createLimeWorkOrder` sums all lime lots without subtracting open orders (`src/farmbench/tools/registry-work-order-lime.ts:103-112`); completion throws on a shortfall (`src/farmbench/engine/crop-operations.ts:741-745`); the scheduler records the failed settlement (`src/farmbench/engine/scheduler/index.ts:2622-2628`). Fertilizer has the reservation check (`src/farmbench/tools/registry-work-orders.ts:1603-1629`; `src/farmbench/engine/state/invariants.ts:940-967`).
- **Why it matters:** two lime orders booked against the same tons both pass creation; the second can never settle, stranding a paid order.
- **Exact fix:** subtract open lime-order reservations in `createLimeWorkOrder` (mirroring the fertilizer path), add the same reservation invariant, and reject an identical open order or accept an idempotency key.
- **Positive regression:** two 10-ton orders against 12 tons → the second is `INSUFFICIENT_INVENTORY`.
- **Negative regression:** after the first completes, the second is accepted with the remaining tons.

## L-3 (Low) Ton unit is undefined (metric tonne vs short ton)

- **Evidence:** catalog unit `t` with the note "its intended ton conversion is unresolved" (`src/farmbench/catalog/data/products/soil_amendment.json:16`); hopper loads assume 1,000 kg per ton (`src/farmbench/tools/registry-work-order-lime.ts:22, 98-102`).
- **Why it matters:** a US short ton is 907 kg, so loads and the kg capacity check can be ~10 % off, and the catalog price basis is ambiguous.
- **Exact fix:** define the unit in the catalog (`short_ton` or `metric_tonne`) and convert explicitly in `createLimeWorkOrder`.
- **Positive regression:** 1 short ton → `ceil((907 × loads)/400)` loads.
- **Negative regression:** metric tonne keeps today's arithmetic.

## L-4 (Low) Lime can lower pH between 6.8 and 7

- **Evidence:** `applyLime` moves pH toward 6.8 in both directions (`src/farmbench/engine/soil.ts:723-730`); the order gate only refuses at pH ≥ 7 (`src/farmbench/tools/registry-work-order-lime.ts:169-175`).
- **Why it matters:** at pH 6.9 a lime pass reduces pH, which contradicts the entity's purpose (quality is unaffected inside [6, 7]).
- **Exact fix:** return the soil unchanged when `ph >= 6.8`, or refuse the order above the sufficiency band.
- **Positive regression:** pH 6.9 + 2 t/ac → pH stays 6.9.
- **Negative regression:** pH 5.8 → unchanged correction to 6.8.

## L-5 (Low) No pH or stale-lime alert

- **Evidence:** the `nutrient:status` alert keys off erosion or P/K only (`src/farmbench/engine/observe-alerts.ts:1183-1192`); `limeStale` is computed but only carried in the decision projection (`:3220-3235, 3295`).
- **Why it matters:** an acid or stale-limed field raises no alert, so the agent must poll status.
- **Exact fix:** emit an alert when pH is below the sufficiency band or lime is stale, naming `apply_lime`/`get_soil_status`.
- **Positive regression:** pH 5.2 field raises the alert.
- **Negative regression:** pH 6.5 field stays quiet.

## L-6 (Medium) Economics not evidenced

- **Evidence:** provisional pH response (`src/farmbench/engine/soil.ts:715-731`); no committed fixed-seed lime-response benchmark.
- **Why it matters:** profitability cannot be claimed from source.
- **Exact fix:** add a committed fixed-seed lime-response benchmark with a published band, or mark the entity non-evaluable economically.
- **Positive regression:** the committed report reproduces the same net return for seed 42.
- **Negative regression:** unlimed control returns less by a documented margin.

## L-7 (Low) `apply_lime` fallback schema over-advertises keys

- **Evidence:** `schemaWithExtraArgs` merges `fallbackArgKeysFor` including `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/registry/schema-extras.ts:20-46`).
- **Why it matters:** the model sees argument keys the handler never reads (F-I4).
- **Exact fix:** add an explicit `apply_lime` key list to `TOOL_ARG_KEYS_BY_NAME`.
- **Positive regression:** schema keys equal the handler surface (`tests/unit/tool-schema-parity.test.ts`).
- **Negative regression:** legacy camelCase aliases still validate.

## L-8 (High) `LIME_AGRONOMIC_WINDOW_CLOSED` rejection is an unregistered code → HARNESS_ERROR

- **Evidence:** `createLimeWorkOrder` returns `code: 'LIME_AGRONOMIC_WINDOW_CLOSED'` when field pH ≥ 7 (`src/farmbench/tools/registry-work-order-lime.ts:169-175`), but the literal is absent from the result-code union (`src/farmbench/tools/tool-codes.ts`). The dispatcher converts unregistered handler codes into `HARNESS_ERROR` and records them in `session.harnessErrors` (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **Why it matters:** a harmless over-liming attempt on a neutral field is scored as a harness fault. The VRA path embeds the same code in its per-zone rows (where it is data, not a result code) and is unaffected.
- **Exact fix:** register `LIME_AGRONOMIC_WINDOW_CLOSED` in `TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES` (`src/farmbench/tools/tool-codes.ts`), or return the registered `VALIDATION_ERROR`/`STAGE_WINDOW`.
- **Positive regression:** `apply_lime` at pH 7.0 → status `rejected`, code `LIME_AGRONOMIC_WINDOW_CLOSED`, `harness: false`.
- **Negative regression:** `apply_lime` at pH 6.0 → accepted, no harness error.
