# Step 1 — Inventory

## Command and current output

`bun run file-size` runs `scripts/check-file-length.ts`. Because the checkout is owned by a
different user, the command needs a per-invocation git safe-directory override (no git
config was changed):

```sh
export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory \
  GIT_CONFIG_VALUE_0=/workspace/farmer-bench
/workspace/.tools/bun run file-size
# $ bun run scripts/check-file-length.ts
# Checked 6234 files against the 1500-line limit (11 baselined oversized files)
# EXIT:0
```

`scripts/check-file-length.ts:19-49` sets `MAX_LINES = 1_500`, excludes `lat.md/**`, and
counts every other tracked text file the way an editor does. Lines 54-87 make it a
**ratchet**: a file is only flagged when it is new and over the cap, or baselined and grown.
The accepted set is `scripts/file-size-baseline.json` (11 paths).

## Over-ceiling files (the eight source modules)

Counts are `wc -l` on the current tree and match the baseline values exactly.

| File | Lines | Baseline | Distinct responsibilities inside the file |
|---|---:|---:|---|
| `src/farmbench/tools/registry/finance.ts` | 2,077 | 2,077 | One `financeToolEntries` array (`:138-2077`) holding 23 finance tools: operating credit, taxes, upkeep, cash-flow/lender status, FSA programs, cooperative, custom offers and ancillary income. |
| `src/farmbench/engine/observe-views.ts` | 1,929 | 1,929 | Bounded sales/valuation slices (`:189-756`), a freeze forecast helper (`:759-789`), `buildObservationContext` (`:791-1537`) and `buildObservationTail` (`:1539-1929`). |
| `src/farmbench/tools/registry/advanced-systems.ts` | 1,795 | 1,795 | 20 private `OrderedToolDefinition` constants (`:80-1770`) aggregated into `advancedSystemsToolEntries` (`:1774-1795`): negotiation, options, forward contracts, ecosystem markets, supply shocks and info read-outs. |
| `src/farmbench/tools/livestock/registry-livestock.ts` | 1,593 | 1,593 | `manageLivestock` dispatcher (`:99-202`), product-unit helpers (`:204-278`), four large action handlers `feed`/`collect`/`water`/`sell` (`:289-1574`), a handler table (`:1576-1583`) and four re-export groups (`:1585-1593`). |
| `src/farmbench/runner/dispatcher.ts` | 1,570 | 1,570 | Session state/types and lifecycle (`:132-524`), session telemetry (`:505-802`), envelope types/helpers (`:295-357, 587-798`), tool invocation (`:803-1450`) and batch invocation (`:1472-1570`). |
| `src/farmbench/validity/calibration.ts` | 1,552 | 1,552 | Revenue calibration (`:24-135`), sweep/types (`:136-205`), band taxonomy (`:206-308`), the `CALIBRATION_BANDS` data array (`:309-1117`), validators/evaluators (`:1120-1289`), acceptance gate (`:1291-1348`), deviation reviews (`:1350-1445`) and evidence/`bandSource` (`:1447-1552`). |
| `src/farmbench/tools/registry-work-orders.ts` | 1,547 | 1,547 | Shared `createOperationWorkOrder` primitive (`:172-384`), fertilizer (`:385-886`), spray (`:862-1202`), irrigation/winterisation (`:1203-1404`), terminate (`:1405-1438`), and activation annotation (`:1441-1547`); also the hub for five work-order leaf modules. |
| `src/farmbench/catalog/source-register.ts` | 1,509 | 1,509 | Types (`:3-32`), the `SOURCE_REGISTER` data array (`:40-1314`), `REQUIRED_SOURCE_CONSTANT_IDS` (`:1321-1409`) and five validator/query functions (`:1412-1509`). |

The other three baselined oversized files are non-source artifacts and are out of scope for
a module split: `docs/reference/tools.json` (2,179),
`agent-extra-readiness/information/subscription-timeliness-farmer/evidence/probe-seed1.json`
(1,558) and `probe-seed1.raw.txt` (1,560).

## Near-ceiling watchlist (`>= 1,400` lines, not baselined)

These are not over the cap today, but a split must not push work *into* them:

| Lines | File |
|---:|---|
| 1,498 | `src/farmbench/runner/results.ts` |
| 1,497 | `src/farmbench/engine/bees.ts` |
| 1,494 | `src/farmbench/tools/registry/labor.ts` |
| 1,492 | `src/farmbench/tools/registry/machinery.ts` |
| 1,490 | `src/farmbench/engine/livestock-cohorts.ts` |
| 1,488 | `src/farmbench/engine/crop-completion.ts` |
| 1,486 | `src/farmbench/tools/registry/storage.ts` |
| 1,479 | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` |
| 1,454 | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` |
| 1,440 | `src/farmbench/tools/registry/observability.ts` |
| 1,436 | `src/farmbench/engine/state/invariants-extra.ts` |
| 1,429 | `src/farmbench/engine/weather.ts` |
| 1,417 | `src/farmbench/tools/registry/observe.ts` |
| 1,416 | `src/farmbench/runner/lifecycle-drivers.ts` |
| 1,400 | `src/farmbench/engine/application-constraints.ts` |

## Prompt examples vs. reality (verified discrepancy)

`code-quality-prompts/07-file-size-modularization.md:37-39` names `engine/programs.ts`,
`engine/worker-performance.ts` and `engine/observe.ts` as example large domain files. Actual
counts are **1,177**, **316** and **1,353** lines respectively — none is at or above the
1,500-line target. The real engine over-ceiling file is `engine/observe-views.ts` (1,929).
The prompt's examples are therefore illustrative, not inventory entries; the split plan in
this folder follows the measured inventory, not the examples.

## Function-size context

`bun run function-size` passes with 0 exceptions (`scripts/check-function-length.ts:5-6`
sets an 800-line cap with empty `EXCEPTIONS`/`FILE_EXCEPTIONS`). The largest functions in
the over-ceiling files are `buildObservationContext` (~747 lines, `observe-views.ts:791-1537`),
`invokeToolCore` (~570 lines, `dispatcher.ts:881-1450`), `waterLivestock` (~314 lines),
`collectLivestock` (~333 lines) and `sellLivestock` (~320 lines). `CALIBRATION_BANDS`
(~809 lines) and `SOURCE_REGISTER` (~1,275 lines) are **data array literals**, not functions,
so they are governed by the file-size gate only.
