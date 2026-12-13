# Findings and fixes: crop protection SKUs

Counts: **Critical 0 · High 1 · Medium 3 · Low 3**.
All findings are source-verified. Runtime behaviour is **not re-probed** (no probe authorized).

| ID | Severity | Title |
|---|---|---|
| PRO-1 | High | Label max-rate hard block bypassed by `rate_l_ac`; `LABEL_RATE_EXCEEDED` unregistered |
| PRO-2 | Medium | `INCOMPLETE_TICKET` is an unregistered code → HARNESS_ERROR |
| PRO-3 | Medium | Annual maximum rate published but never enforced |
| PRO-4 | Low | Label-by-crop index is permanently empty |
| PRO-5 | Medium | Economics not evidenced |
| PRO-6 | Low | Expiry is lot-id-marker based with a caller override |
| PRO-7 | Low | `spray_field` fallback schema over-advertises keys |

## PRO-1 (High) Label max-rate hard block bypassed by `rate_l_ac`; `LABEL_RATE_EXCEEDED` unregistered

- **Evidence:** the booking pre-check reads only `numberArg(input, 'rateLPerAcre', 0)` (`src/farmbench/tools/registry/field-work.ts:421-438`), while the handler accepts `rateLPerAcre|rateLPerAc|rate_l_ac|rate` (`src/farmbench/tools/registry-work-orders.ts:1821-1825`); `rate_l_ac` is not in `TOOL_ARG_ALIASES` (`src/farmbench/tools/registry-types.ts:264-306`). Settlement only prices the over-rate through `subLabelRateOutcome` (`src/farmbench/engine/crop-operations.ts:978-1001`). The code `LABEL_RATE_EXCEEDED` (`src/farmbench/engine/application-constraints.ts:1142`) is absent from `src/farmbench/tools/tool-codes.ts`, so the dispatcher returns `HARNESS_ERROR` when it does fire (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **Why it matters:** the tool description advertises a hard max-rate block "in every mode", but the documented snake_case spelling skips it entirely, and the camelCase spelling produces a harness fault. This is a compliance and scoring gap.
- **Exact fix:** read the rate through the same alias helper as the handler (`rateLPerAcre ?? rateLPerAc ?? rate_l_ac ?? rate`) before the label check, and register `LABEL_RATE_EXCEEDED` in `TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES`.
- **Positive regression:** `rate_l_ac` above the label maximum → `rejected` with `LABEL_RATE_EXCEEDED`, `harness: false`, no inventory consumed.
- **Negative regression:** rate at the maximum → booked normally.

## PRO-2 (Medium) `INCOMPLETE_TICKET` is an unregistered code → HARNESS_ERROR

- **Evidence:** returned under `ticketPolicy: 'strict'` (`src/farmbench/tools/registry-work-orders.ts:1936-1948`); absent from `src/farmbench/tools/tool-codes.ts`; dispatcher converts unknown codes to `HARNESS_ERROR` (`src/farmbench/runner/dispatcher.ts:1495-1512`).
- **Why it matters:** an incomplete strict ticket is an agent error, not a harness fault.
- **Exact fix:** register `INCOMPLETE_TICKET` as a domain rejection (or return `VALIDATION_ERROR`).
- **Positive regression:** strict ticket missing `mapRef` → clean rejection naming the missing field.
- **Negative regression:** complete ticket → booked.

## PRO-3 (Medium) Annual maximum rate published but never enforced

- **Evidence:** labels declare `annualMaxRateLPerAcre` (`src/farmbench/engine/application-constraints.ts:685, 707-764`) and it is surfaced in a view (`:816-818`), but no booking or settlement path sums the year's passes against it.
- **Why it matters:** the annual cap is advertised data with no consequence; an agent can legally exceed it across repeated passes.
- **Exact fix:** accumulate applied litres per product per crop year at settlement and refuse a pass that would exceed `annualMaxRateLPerAcre` (or price it as a label violation).
- **Positive regression:** two passes summing above the annual cap → second refused or flagged.
- **Negative regression:** passes below the cap → unchanged.

## PRO-4 (Low) Label-by-crop index is permanently empty

- **Evidence:** `CROP_PROTECTION_LABELS_BY_CROP` is built from `label.crops`, but no label row defines `crops` (`src/farmbench/engine/application-constraints.ts:696-785`), so `labeledProtectionProductsForCrop` always returns `[]` (`:787-790`) and the observation falls back to `''` (`src/farmbench/engine/observe.ts:339`).
- **Why it matters:** a crop-scoped label readout silently shows nothing.
- **Exact fix:** add `crops` to each label row (or derive the index from `CROP_PROTECTION_LABELS_BY_CROP` consumers' real needs).
- **Positive regression:** `labeledProtectionProductsForCrop('corn')` returns the corn-labelled products.
- **Negative regression:** unlabelled crop returns `[]`.

## PRO-5 (Medium) Economics not evidenced

- **Evidence:** no SKU-attributable calibration; efficacy/pest magnitudes are provisional (F-03).
- **Why it matters:** profitability cannot be claimed from source.
- **Exact fix:** add a committed fixed-seed spray-response benchmark with a published band, or mark the entity non-evaluable economically.
- **Positive regression:** the committed report reproduces the same net return for seed 42.
- **Negative regression:** untreated control returns less by a documented margin.

## PRO-6 (Low) Expiry is lot-id-marker based with a caller override

- **Evidence:** `expiredLot` is found by `lot.id.toUpperCase().includes('EXPIRED')`, and `expiredStockOverride` waives the refusal (`src/farmbench/tools/registry-work-orders.ts:1914-1916, 2010-2024`). No lot carries engine expiry metadata.
- **Why it matters:** no real shelf life exists, so the check is cosmetic and overridable.
- **Exact fix:** stamp expiry on delivered lots and derive the override from a persisted supervisor record rather than a caller boolean.
- **Positive regression:** an aged lot → `EXPIRED_STOCK` without an override.
- **Negative regression:** fresh lot → booked.

## PRO-7 (Low) `spray_field` fallback schema over-advertises keys

- **Evidence:** `schemaWithExtraArgs` merges `fallbackArgKeysFor` including `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/registry/schema-extras.ts:20-46`).
- **Why it matters:** the model sees keys the handler never reads (F-I4).
- **Exact fix:** add an explicit `spray_field` key list to `TOOL_ARG_KEYS_BY_NAME`.
- **Positive regression:** schema keys equal the handler surface (`tests/unit/tool-schema-parity.test.ts`).
- **Negative regression:** legacy camelCase aliases still validate.
