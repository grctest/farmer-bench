# Stage 4 — Biogas

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`build_digester`, `settle_biogas_revenue`, `apply_digestate`: herd-size gate, structure/NAV, annual revenue idempotency, nutrient return, and live Night caller status.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` orders 133/134/135 | `markets`, `M/A/E`, one each |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `fieldId/field_id` for digestate |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | string typing |
| Handler | diversification invokes | pass state/clock/fieldId only |
| Engine mutation | `src/farmbench/engine/diversified-enterprises.ts#buildDigester`, `#settleBiogasRevenue`, `#applyDigestate`, `src/farmbench/engine/soil.ts#applyNutrients` | digester structure, revenue, digestate lot, soil N/residue |
| Scheduler / Night caller | manual tool; `settleBiogasRevenue` has no Night caller | confirmed by grep |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState` | one digester, annual stamp |
| Observation | `get_enterprise_status` digesters list | – |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | capital, biogas cash, digestate inventory |

## Positive path

`buildDigester` requires `DIGESTER_MIN_HEAD = 100` head and `powerAvailable`, posts capital, and appends a structure. `settleBiogasRevenue` pays `DIGESTER_ANNUAL_REVENUE_CENTS` once per year (`lastSettledYearIndex`) and mints a `DIGESTATE-<id>-<year>` inventory lot. `applyDigestate` checks for a digester and unconsumed lot, consumes weight via `consumeInventoryQuantity`, debits fertilizer/credits inventory, and calls `applyNutrients` plus a residue bump.

## Negative / guard path

`SCALE_NOT_MET` (with `enablingTool: 'buy_livestock'`), `PRECONDITION_FAILED` (power unavailable or no digester), `ALREADY_BUILT`, `ALREADY_SETTLED`, `FIELD_IS_ENERGY_SITE`, `ALREADY_APPLIED`, `UNKNOWN_FIELD`, and `NO_DIGESTATE_INPUT` (with `enablingTool: 'settle_biogas_revenue'`).

## Findings

- **F18-02 (Medium):** `settleBiogasRevenue` posts `inventory debit / other_income credit` for `digestateValueCents` at settlement, creating inventory asset and income that were never realized as cash or tied to a produced lot. Fix: book the digestate value only when the lot is produced/consumed, or post a cost-of-production debit to balance the income.
