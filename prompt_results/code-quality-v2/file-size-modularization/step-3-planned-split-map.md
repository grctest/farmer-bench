# Step 3 — Planned split map

Three high-value splits are planned in detail; others are follow-on candidates. Nothing was applied — the map is text for a later implementation pass.

## Split A — `engine/observe-views.ts` (3,467 → four modules)

| New file | Symbols / blocks moved | Re-export from `observe-views.ts` |
|---|---|---|
| `engine/observe-views/sales.ts` | `buildSalesObservationSlices` (:601) and its sales/grade/lot slice builders | yes — `export { buildSalesObservationSlices } from './observe-views/sales.ts'` |
| `engine/observe-views/weather.ts` | weather/externalities slice builders currently in the large middle section | yes |
| `engine/observe-views/tail.ts` | `buildObservationTail` (:2727) and its alert/notice assembly | yes |
| `engine/observe-views.ts` (remainder) | shared slice context type + view assembly entry points | n/a |

**Invariants:** preserve the fixed derivation order and conditional spreads in each block; use `core/canonical.ts#compareCodeUnits` for anything hash-relevant; do not add a locale `sort()`; `engine` must not import `tools`/`runner`/`observe`/`persistence`.

## Split B — `tools/registry/machinery.ts` (3,119 → group files)

| New file | Symbols moved | Re-export |
|---|---|---|
| `tools/registry/machinery-contractor.ts` | `hire_contractor` invoke handler (:2012) plus quote/capacity helpers | yes — registry entry keeps importing from `machinery.ts` |
| `tools/registry/machinery-auction.ts` | machinery auction handlers | yes |
| `tools/registry/machinery-configure.ts` | configuration/repair handlers | yes |
| `tools/registry/machinery.ts` (remainder) | shared machinery helpers and the `TOOL_REGISTRY` contribution | n/a |

**Invariants:** the `TOOL_REGISTRY` tool list, input schemas, phase labels and result codes stay byte-identical; registry/schema parity tests must stay green (`lat.md/navigation.md:27`).

## Split C — `engine/crop-completion.ts` (2,823 → completion modules)

| New file | Symbols moved | Re-export |
|---|---|---|
| `engine/crop-completion-harvest.ts` | `applyHarvestCompletion` (:1438) and its direct helpers | yes |
| `engine/crop-completion.ts` (remainder) | dispatcher for other completion kinds + shared types | n/a |

**Invariants:** keep the `uniform(seed, 'stones.damage', …)` call at :2448 and the three ledger postings at :2462/:2494/:2515 in their current order; keep conditional spreads at :1745/:2318.

## Follow-on candidates (no map this pass)

`engine/observe.ts` (2,767), `tools/registry/observability.ts` (2,589), `tools/livestock/registry-livestock.ts` (2,513), `tools/registry/storage.ts` (2,400), `tools/registry/finance.ts` (2,378), `engine/scheduler/index.ts` (2,250). Each has an existing per-group or per-stage sibling directory to extend.

## API guarantee

No public export name changes: `src/farmbench/index.ts` / `public-engine.ts` / `public/engine.ts` export sets stay identical, so `scripts/check-api-barrels.ts` and `api-manifest.json` (schemaVersion 1) remain green.
