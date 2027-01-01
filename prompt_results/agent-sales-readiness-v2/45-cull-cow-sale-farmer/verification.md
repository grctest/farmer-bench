# Verification

Re-verified on 2026-12-29 against the current `src/`, `lat.md/` and probe tree, with fixed-seed (`--seed 1`) dispatcher probes.

## Source symbol anchors and live callers

| Anchor | Present | Live caller chain |
|---|---|---|
| `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` | yes (module-private handler) | `LIVESTOCK_ACTION_HANDLERS.sell` in the same file → tool `manage_livestock` (`src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, order 81) → `invokeTool`; probe `manage_livestock {action:'sell'}` → `OK` |
| `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead` | yes | `sellLivestock`, `cull_livestock` (`animal-care.ts`), `get_cull_quote` (`quotes.ts`), `observe-views.ts` cull slice, `livestock-processing.ts`, `zone-observability.ts`, `market-rhythm.ts` |
| `src/farmbench/engine/livestock-ration.ts#cullPriceCurve` | yes | `sellLivestock`, `cullQuoteForHerd`, `observe-views.ts`, `quotes.ts#getCullQuote`, `registry-livestock-followups.ts`; **not** called by `cull_livestock` |
| `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` | yes | `livestock-sale-gate.ts#livestockSaleGate` (line 719) → `liveHeadSaleGateBlock` → both cull outlets; also `food-safety-residue-lab.ts:67`, `observe-alerts.ts:5011`. Its `gateContext` branch has **no** caller. |
| `src/farmbench/engine/livestock-welfare.ts#transportWelfare` | yes | `sellLivestock` (caller-controlled), `cull_livestock` (hardcoded standard/4 h), `livestock-processing.ts` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | `get_observation` (`src/farmbench/tools/registry/observe.ts`), `buildSalesObservationSlices` → `boundSalesSlices` in `observe-views-slices.ts` |
| `src/farmbench/tools/input-schema-fallbacks.ts` (+ `.json`) | yes | `fallbackArgKeysFor('manage_livestock')`; `manage_livestock` accepts `transportCondition`, `transportHours`, `priceCentsPerHead` (probe: accepted, ignored where appropriate) |

Additional symbols traced: `src/farmbench/tools/registry/animal-care.ts#cull_livestock` (tool, order 92, registered in `src/farmbench/tools/registry.ts:201` via `animalCareToolEntries`), `src/farmbench/tools/registry/quotes.ts#getCullQuote`, `src/farmbench/tools/registry/market-rhythm.ts` (`manage_markets` action `weight`), `src/farmbench/engine/profit-opportunities.ts` (`sell_cull`), `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` / `SALES_SLICE_PRUNE_ORDER`.

## Docs read

- `README.md`
- `lat.md/livestock.md`
- `lat.md/livestock-systems.md`
- `lat.md/marketing-channels.md`
- `lat.md/community-welfare.md#Animal care`

## Probe inventory (seed 1)

| Probe | Result | Output |
|---|---|---|
| `probes/probe-cull-loop.ts` | `get_observation` → `sales.culls` undefined; `get_cull_quote` → prime 111,840; `manage_livestock action:sell` → OK, cash +262,735, `ignoredArgs`, `rejectedCullArgs`, movement + herd head 0 | `probes/probe-cull-loop.output.txt` |
| `probes/probe-outlet-divergence.ts` | `cull_livestock` 106,015¢/head (514,173) vs `manage_livestock action:sell` 65,072¢/head (309,287) vs `manage_markets action:weight` advice 63,609¢/head | `probes/probe-outlet-divergence.output.txt` |
| `probes/probe-observation.ts` | bounded `sales` prunes `culls`; unbounded contains it (12,395 chars); `get_cull_quote` ignores condition; `sell_cull` opportunity → `send_to_processing` | `probes/probe-observation.output.txt` |
| `probes/probe-gates-and-transport.ts` | `STANDSTILL_BLOCK`, `WITHDRAWAL_BLOCKED`, careful vs poor net 371,691 vs 262,735, violation true, standing 50→54, ledger balanced | `probes/probe-gates-and-transport.output.txt` |
| `probes/probe-season-capped.ts` | 15 Night ticks, day 16, no invariant failure, cash −179,306 pre-sale; full 365-day season not run | `probes/probe-season-capped.output.txt` |

## Known test coverage

- `tests/unit/tools/wave-c-coop.test.ts` — caller price marks ignored, engine settlement.
- `tests/unit/engine/livestock-*` — cull class, welfare and gate unit coverage.
- No test asserts `cull_livestock` and `manage_livestock action:sell` agree on price for the same herd (the F-01 regression gap).

## Summary

- Anchors checked: 7 named + 6 traced
- Missing anchors: 0
- Dead branches found: 1 (`saleGateForHerd` `gateContext`)
- Divergent duplicate outlets: 1 (`cull_livestock` vs `manage_livestock action:sell`)
- Gaps: 1 (365-day season)

## Post-implementation verification (2026-12-31)

Re-ran the audit probes against the fixed tree and added one fresh fixed-seed
probe (`probes/probe-v2-fixed.ts` → `probes/probe-v2-fixed.output.txt`) plus a
regression suite.

### Probe results

| Probe | Result | Output |
|---|---|---|
| `probes/probe-outlet-divergence.ts` | `cull_livestock` and `manage_livestock action:sell` both `priceCentsPerHead: 64754`, `cullClass: 'dairy_cow'`; `sell_cull`/advice unchanged | stdout (see fresh probe below) |
| `probes/probe-observation.ts` | bounded `sales` now includes `culls`; `get_observation sales.culls` populated; `sell_cull` opportunity → `manage_livestock` / `manage_livestock action:sell`; herd has `daysSinceBirth` + `cullClass`; `get_cull_quote` enablingTool → `manage_livestock action:sell` | stdout |
| `probes/probe-gates-and-transport.ts` | `STANDSTILL_BLOCK`, `WITHDRAWAL_BLOCKED`, careful 371691 vs poor 262735 net, violation true, standing 50→54, ledger balanced | stdout |
| `probes/probe-season-capped.ts` | **Blocked** — fails before any sale with `TypeError: [livestock] herd H-001 head must equal the living individual rows` at `src/farmbench/engine/state/invariants.ts:315` in the first Night tick (unrelated shared-tree change) | stderr |
| `probes/probe-v2-fixed.ts` | `sales.culls present: true`; `sell_cull → manage_livestock`; status cull read (`daysSinceBirth 400`, `cullClass dairy_cow`, `cullQuoteCentsPerHead 63609`); `get_cull_quote` enablingTool `manage_livestock action:sell`; outlet parity `64754 64754 equal= true`; settlement tickets `CULL-H-V2-A-0-1-1` / `CULL-H-V2-B-0-1-1`; cull transport careful 330245 vs poor 233438 (`violation= true`, `score= 20`) | `probes/probe-v2-fixed.output.txt` |

### Commands and results

- `bun test tests/unit/agent-sales-readiness-v2-cull-cow-sale-farmer.test.ts` — **9 pass, 0 fail** (F-01, F-02, F-03/F-11, F-04/F-06, F-05, F-08, F-09/F-12).
- `bun test tests/unit/agent-readiness-v6-dairy-cull-replacement-farmer.test.ts` — **15 pass, 0 fail**.
- `bun test tests/unit/engine/animal-care-sale-posting.test.ts` — **3 pass, 0 fail**.
- `bun test tests/unit/w2-sale-gates.test.ts` — **8 pass, 0 fail**.
- `bun test tests/unit/agent-readiness-v6-breeding-genetics.test.ts` — **16 pass, 0 fail**.
- `bun test tests/unit/entity-readiness/animals-broiler.test.ts` — 34 pass, 1 unrelated failure (`BR-01 batch minimums…`, outside this lens).
- `bun test tests/unit/entity-readiness/animals-dairy-cow.test.ts` — 41 pass, 1 unrelated failure (`F-10 dry-off…`, outside this lens).
- `bunx biome check` on the touched files — formatting clean on the changed regions; only pre-existing lint warnings remain elsewhere in those files.
- `bun run scripts/check-lat-coverage.ts` — only pre-existing duplicate/unreferenced report rows; the new `lat.md/livestock.md` claim anchors resolve.

### Note on `probes/probe-cull-loop.ts`

That original probe sends `priceCentsPerHead` / `priceCentsPerKg` through the
dispatcher and expects them echoed in `ignoredArgs`. Current closed-schema
policy (`REJECTED_PRICE_ARG_KEYS`, enforced by
`tests/unit/tool-schema-parity.test.ts`) rejects caller price marks at the
boundary with `VALIDATION_ERROR` instead. Engine settlement is still the only
pricing authority; `probes/probe-v2-fixed.ts` and the new regression test cover
the clean settlement path.
