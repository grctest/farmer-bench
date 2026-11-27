# Stage 3 — Annual care

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`prune_perennial_block` and `thin_perennial_fruit`: wrap-around windows, once-per-year stamps, cash costs, crop-load bounds, missed-window alerts, and retry without duplicate charges.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` orders 148/149 | `field_work`, `M/A/E`, one each |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#COMMON_TOOL_ARG_KEYS` | `fieldId`, `cropLoadPct` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | numeric/string typing enforced at generated schema |
| Handler | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` prune/thin invokes | merges `careWindowData` into success and rejection payloads |
| Engine mutation | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#thinFruit`, `#applyBlockWork`, `#inWindow` | stamps `lastPruneYearIndex`/`lastThinYearIndex`, posts labour/cash ledger |
| Scheduler / Night caller | none (synchronous paid work) | — |
| Persisted state / invariants | `src/farmbench/engine/state/field-state.ts#PerennialBlockState` | bounded crop load and annual stamps persist |
| Observation | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts`, `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts` | `nextOpenDay`/`nextOpenYearIndex` enable retry next window |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents` | labour debit / cash credit once per year |

## Positive path

`inWindow` implements wrap-around dormancy (e.g. apple 350–70) and thinning (100–160). `pruneBlock` charges `pruneCostCentsPerAcre`, stamps `lastPruneYearIndex`/`lastPruneDay`; `thinFruit` validates 0–100, charges `thinCostCentsPerAcre`, stamps `lastThinYearIndex` and the rounded `cropLoadPct`. Each calls `applyBlockWork` once, so a second attempt in the same year returns `PRECONDITION_FAILED` without a second charge.

## Negative / guard path

`UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED` (window closed or already stamped), `VALIDATION_ERROR` (non-finite/out-of-range crop load), and `INSUFFICIENT_FUNDS`. Rejections return the original state object unchanged and include `expectedWindow`, `windowOpen`, and `nextOpenDay`.

## Findings

No stage-specific finding.
