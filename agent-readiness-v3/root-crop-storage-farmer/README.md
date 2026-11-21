# Root-crop storage farmer — agentic readiness audit (v3 re-analysis)

## Scope

This folder audits whether an AI agent can run a **narrow root-crop enterprise** — potatoes and sugar beets, where the edge is curing, storability, blight/cure outcomes and root storage rather than grain drying — end-to-end through FarmBench's public tool surface over a 365-day season. Grain/elevator, livestock, apiary and value-added processing are out of scope except where they share storage or sale plumbing.

This is a **genuine re-analysis of the current tree**, not a copy of `agent-readiness/root-crop-storage-farmer/` or `agent-readiness-v2/root-crop-storage-farmer/`. Every finding was re-derived from current source and re-probed with fixed seed `1`. The v1 and v2 folders were consulted as context only.

## Method

- Grounded in all non-test `lat.md/*.md` docs plus root `README.md`, focusing on `lat.md/crop-operations`, `lat.md/crops`, `lat.md/marketing-channels`, `lat.md/enterprise-economics`, `lat.md/tool-catalog`, `lat.md/scheduler`, `lat.md/tools`, `lat.md/simulation`.
- Verified current source rather than trusting v1/v2 line numbers or claimed fixes.
- Ran fixed-seed (`1`) dispatcher probes via `createRun` → `createSession` → `invokeTool` (Bun at `/workspace/.tools/bun`): orientation reads; a full plant → tend → harvest → store → nightly-decay → sale loop for **both** potato and sugar beet; a direct-channel sale; schema/tool discovery. `advance_one_day` was used for reliable day advancement; `sell_spot`/`sell_direct` were issued in the Evening phase. No live model provider was used; no source files were modified.
- Cite `lat.md/<file>#<Section>` and `src/<path>:<line>` / `src/<path>#<symbol>`. All cited lines were checked against the current tree.

## Bottom line (fresh)

**The root-crop loop now works end-to-end for both potatoes and sugar beets.** A seed-1 probe planted potatoes on day 55, harvested a graded `US No. 2` `cwt` lot on day 154, stored it into an auto-provisioned `ROOT-STORE-*` structure, decayed it 122 → 120 cwt over three nights with the grade regrading intact, and sold it through `sell_spot` for +145,547¢ net cash; a second probe did the same for a 385 `t` sugar-beet lot (decayed to 381 `t`, +1,348,751¢ net cash). `sell_direct` through `direct_local` also settles real cash for potato lots.

The post-v2 remediation passes closed **every formerly-open functional blocker**: the `t`-into-`cwt` storage crash, cold-seedbed silent zero yield, hidden blight/rotation state, the missing potato-blight label/product, the divergent disease signals, dead harvest-damage helpers, grade regrading on decay, settled-value pricing, root-capacity auto-provisioning, specialist harvest activation, and schema/discovery gaps. All are verified fixed below.

What **still** matters now:

1. **No profitable fixed-seed root season (NEW-5, still-open, High).** The committed reference still loses ~$50k on every seed (`docs/reference/scripted-year-baseline.json`), the scripted driver plants only `corn_early`/`soybean` (`src/farmbench/runner/scripted.ts:22`), and root economics remain provisional. A well-timed single potato lot grosses >$66k, so the ceiling is not the problem — calibration, a root baseline and a profitability floor are, and they require external economic data.
2. **Late storage freezes shrink (V3-1, NEW, Medium).** `store_root_crop` overwrites `storageQuality.storedDay` at store time while retaining the `storageLossPct` accrued since harvest (`src/farmbench/tools/registry/storage.ts:1411-1425`). A lot stored 96 days after harvest had `storageLossPct ≈ 0.33` at store and then stopped decaying entirely, because `advanceStoredCropQuality` computes its target from `storedDay` and the retained loss already exceeds it (`src/farmbench/engine/crop-quality.ts:426-436`). Prompt storage soon after harvest; the edge case needs a fix.
3. **Sale-channel / bin-spoilage residuals (RC8b, still-open, Low).** `sell_product` still redirects crop lots to `settle_elevator` (`src/farmbench/tools/registry/markets.ts:1104`) although `haul_load` refuses non-`bu` lots, `sell_direct` selects the first matching lot rather than an explicit `lotId` (`src/farmbench/tools/registry/market-channels.ts:306`), and bin-prep/mixing spoilage remains grain-only. None blocks the core `sell_spot` root sale.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| RC1 | Critical | FIXED | Stored-crop shrink writes safe-integer quantities (`crop-quality.ts:442`); probe 122→120 cwt clean. |
| RC2 | Critical | FIXED | Beet harvest lots carry `storability`/`curingDays`/`storageLossPct` (`crop-quality.ts:364-380`). |
| NEW-1 | Critical | FIXED | `store_root_crop` rejects unit mismatch (`storage.ts:1362-1374`); real 385 `t` beet lot stored with no invariant crash. |
| RC3 | High | FIXED | Root capacity auto-provisioned (`storage.ts:1350-1353`); root lever advertised (`profit-opportunities.ts:58-62`). |
| RC4 | High | FIXED | Default root harvest activates (`kind:'specialist'`/covering-implement fallback); probe harvested with default tractor. |
| RC5 | High | FIXED | `get_field_status` exposes blight/rotation/plough; `scout_field` publishes cure-driving blight; rotation inoculum checked at planting (`registry-work-order-planting.ts:617`). |
| RC6 | High | FIXED | `fungicide-blight` product + crop-indexed label table (`application-constraints.ts:573,590`). |
| NEW-2 | High | FIXED | Cold-seedbed root planting returns `COLD_SEEDBED_ZERO_YIELD` (`registry-work-order-planting.ts:600`). |
| NEW-4 | Medium | FIXED | Scout disease is now the cure-driving `blightPressure` with `blightPressureSource:'blight_cure_model'` (`field-work.ts:642`). |
| NEW-3 | Medium | FIXED | `rockIngestionOutcome` and `headerMismatchOutcome` wired into production (`crop-completion.ts:874`, `activation.ts:606`). |
| RC7 | Medium | FIXED | `get_soil_status` alias exists; prompt cheat sheet includes `lotId` (`prompt.ts:123`). |
| RC8 | Medium | FIXED (core) | Grade regrades on decay (`regradedRootGrade`), settled value reaches cash, delivery slots deduped; see RC8b for residuals. |
| NEW-5 | High | still-open | No profitable calibrated root season / no root baseline; needs external economic data. |
| RC8b | Low | still-open | `sell_product` redirect, `sell_direct` lot targeting, bin spoilage still grain-shaped. |
| V3-1 | Medium | NEW | Late store resets decay clock and freezes storage shrink. |

## Document map

| Document | Stage / scope |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Field status, crop guide, soil/pH, profit levers |
| [stage-2-acquisition-and-planting.md](stage-2-acquisition-and-planting.md) | Seed ordering, planting, rotation spacing, soil prep, cold-seedbed gate |
| [stage-3-tending.md](stage-3-tending.md) | Blight pressure, spray label/REI, scouting, irrigation |
| [stage-4-harvest.md](stage-4-harvest.md) | Graded lots, blight/cure/sugar quality, specialist harvesters, damage |
| [stage-5-cure-and-store.md](stage-5-cure-and-store.md) | `store_root_crop`, catalog curing data, capacity/units, nightly decay, V3-1 |
| [stage-6-sale.md](stage-6-sale.md) | `sell_spot`, direct channels, grade-adjusted cash, freight, RC8b |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed payback and calibration gap (NEW-5) |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact file/symbol fixes, v1/v2 status |

## Severity legend

- **Critical** — terminates the run or makes the root-storage enterprise impossible.
- **High** — silently destroys value or exposes a documented root decision as unreachable/unobservable.
- **Medium** — degraded information, comparability, or a recovery path; workarounds exist.
- **Low** — advisory residual with a functioning workaround.
- **FIXED** — v1/v2 finding re-verified current source and seed-1 probe; no fix required now.
