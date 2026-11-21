# Variety-selection farmer — agentic readiness audit (v3)

## Scope

This folder audits FarmBench for one narrow strategy: a **seed-variety matcher** whose edge is fit — ranking varieties against field stress and market destination, ordering matched seed with refuge compliance, and planting the right genetics on the right acres. The question is whether that variety tech tree works end-to-end through the **public tool surface** over a full 365-day season with fixed seed `1`. This is a genuine re-analysis of the current tree; there is no v1/v2 `variety-selection-farmer` folder. Related crop/IP/planting-window audits were skimmed for format only, never copied. Home life, succession, fertility, irrigation, pest control, and marketing are out of scope except where a variety decision changes them (`prompts/56-variety-selection-farmer.md` §5).

## Method

- Read all non-test `lat.md/*.md` docs plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/enterprise-economics`, `lat.md/crops`, `lat.md/machinery-labor`, `lat.md/compliance-trade`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/tools`, `lat.md/scheduler`, `lat.md/observe` (via `lat.md/tools`), and `lat.md/agent-readiness`.
- Adopted the persona and used only the public dispatcher (`createRun({ seed: '1' })` → `createSession` → `invokeTool`; `listTools()` = 401 tools). No live model provider was used.
- Seed-1 probes covered: field/soil orientation; `get_variety_ranking` with and without its required inputs; `order_input` with variety, refuge attestation, seed-lot traits, and a bulk order; `plant_field` with engine and catalog variety ids; work-order `effectData`; 10-day settlement of 5 varieties on the same field; saved-trait-seed licensing; and four full 365-day `scoreFarmRun` comparisons.
- Traced all seven section-3 stages for exposed / reachable / functional (real state mutation and settlement, not no-op or notice-only). Every cited `src/<path>:<line>` and `<symbol>` was checked against the current tree.
- Wrote documents only; no source, `lat.md/`, `CHANGELOG.md`, or other folders were modified.

## Fresh bottom line

**Variety fit is genuinely live at settlement, but the agent cannot compute the ranking, the catalog SKUs it can actually buy are only half-wired, refuge compliance is notice-only, and a perfectly matched year still loses more than doing nothing.**

What works now (probe-confirmed):

1. Planting a named variety settles real, variety-differentiated yield. On seed 1, 40-acre class-B field, full seeding rate, 10 days: `corn-95rm` settled `yieldPotentialPerAcre` **83.72**, `corn-105rm` **76.88**, `corn-115rm` **0** (cold seedbed killed germination). The work order carries `varietyId`, `varietyYieldFactor`, and `varietyGddTarget` in `effectData` (`src/farmbench/tools/registry-work-order-planting.ts:383-398`), and settlement applies the factor plus cold-tolerance and drought/disease sensitivity reweighting (`src/farmbench/engine/crop-completion.ts:450-545`).
2. Ordering a variety is real: `order_input` rewrites the product id to `seed-corn::corn-105rm`, applies the SKU premium, mints a certified seed lot, charges the non-refundable deposit, and rolls a seeded supplier shock (probe produced `INPUT_ETA_REVISED`) (`src/farmbench/tools/registry/inputs.ts:55-134`, `src/farmbench/engine/input-market.ts:274-281`, `:832-845`).
3. Saved-trait-seed stewardship is a hard block with a real fine: planting an unlicensed saved lot returned `LICENSE_REQUIRED` and posted **50,000c**; `relicense_seed` clears it (`src/farmbench/tools/registry-work-order-planting.ts:408-418`, `src/farmbench/tools/registry/inputs.ts:324-360`).
4. Soil class reaches yield: the seed-1 field reported `soilClass: 'B'` with `soilClassYieldMultiplier: 0.85` in `get_soil_report`, and settlement used the same 0.85 (`src/farmbench/engine/crop-completion.ts:427`).
5. Relative selection pays at the margin across a full year: seed-1 profits were −5,793,255c (`corn-95rm`), −5,824,161c (`corn-105rm`), −5,878,352c (`corn-115rm`) — an ~85,097c spread between best and worst.

What breaks **now**:

1. **NEW (High): the ranking tool's two decisive inputs are not exposed anywhere.** `get_variety_ranking` requires `remainingGdd` and `frostRisk`; calling it with only `crop` returned `VALIDATION_ERROR: remaining season GDD must be finite and non-negative`. No tool or observation publishes either value (`src/farmbench/tools/registry/observe.ts:1275-1281`, `src/farmbench/engine/observe.ts`).
2. **NEW (High): two disjoint variety vocabularies.** `get_variety_ranking` ranks only the 6 hardcoded engine `VARIETIES` (`corn-95rm`, …), while the catalog's 5 SKUs (`corn_early_95rm`, `corn_full_110rm`, …) carry the premiums and are what `order_input`/`plant_field` accept. `rankCatalogVarieties` has zero live callers (`src/farmbench/catalog/varieties.ts:224`).
3. **NEW (High): catalog-variety traits are inert at settlement.** Trait lookup uses `varietiesForCrop` (engine ids only), so catalog SKUs get no cold-tolerance germination bonus and no drought/disease sensitivity reweighting. Probe: `corn_early_95rm` and `corn_full_110rm` both settled `seedQuality: 0`, `yieldPotentialPerAcre: 0` on seed 1, while same-maturity engine `corn-95rm` settled 0.6437 / 83.72 (`src/farmbench/engine/crop-completion.ts:453,468,538-545`).
4. **NEW (High): refuge compliance is notice-only.** A 2/40-acre refuge order returned `OK` plus `SEED_REFUGE_SHORTFALL` claiming "planting-side block applies at planting", but `refuge` appears nowhere in the planting tool or crop-completion; the field planted normally (`src/farmbench/engine/input-market.ts:792-813`).
5. **NEW (Medium): lime staleness and stone-damage probability are advisory/off-phase.** `limeStaleStatus` is read only by `get_soil_report` (`src/farmbench/tools/registry/observe.ts:963`), never by settlement; `stoneDamageProbability` is a harvest-time, root-crop-only roll (`src/farmbench/engine/crop-completion.ts:1081-1095`), not an establishment effect for row crops.
6. **still-open (Critical): no fixed-seed year is profitable, and the strategy is worse than idling.** Seed-1 no-plant loss was −5,407,987c; the best matched planting was −5,793,255c (≈$3,853 worse). The reference baseline is −5,634,594c (`docs/reference/scripted-year-baseline.json`). Requires external economic calibration.

Post-v2 context (verified, not blindly trusted): the bind-or-queue planting fix, seed consumption guard, settled-sale path, domain-rejection result codes, and saved-seed licence seam are all present in current code. None closed the variety-specific gaps above.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| V-01 | High | NEW | Primary orientation tool `get_field_status` omits soil class, compaction, and stone load. |
| V-02 | Medium | NEW | No per-field stress history; `fieldHistory` carries only crop/year/yieldPerAcre. |
| V-03 | High | NEW | `get_variety_ranking` requires `remainingGdd`/`frostRisk` that no tool or observation exposes. |
| V-04 | High | NEW | Two disjoint variety vocabularies; catalog ranking (`rankCatalogVarieties`) is dead code. |
| V-05 | High | NEW | Catalog-variety traits inert at settlement; catalog SKUs zeroed seed quality on seed 1. |
| V-06 | High | NEW | Refuge shortfall is notice-only; the promised planting-side block does not exist. |
| V-07 | Medium | NEW | Seed stock cap (20,000,000) is non-binding; `INSUFFICIENT_FUNDS` fires first. |
| V-08 | Medium | NEW | `get_crop_guide` publishes no per-acre seeding rate; under-seeded orders settle near-zero yield. |
| V-09 | Low | NEW | `LICENSE_REQUIRED` does not name `relicense_seed` as a recovery tool. |
| V-10 | Medium | NEW | Lime staleness is advisory-only; `LIME_STALE_SEASONS` never reaches yield settlement. |
| V-11 | Medium | NEW | Stone damage is a harvest-time root-crop roll, not an establishment effect; stone load not observable pre-plant. |
| V-12 | Critical | still-open | No profitable 365-day year; best matched planting loses ~$3,853 more than idling at seed 1. |

## Document map

- [stage-1-orientation.md](stage-1-orientation.md) — field status, soil class, compaction, stress history, and the missing ranking inputs.
- [stage-2-ranking.md](stage-2-ranking.md) — `get_variety_ranking`, the engine/catalog variety split, and dead catalog ranking.
- [stage-3-ordering.md](stage-3-ordering.md) — variety SKUs, deposits, refuge attestation, supplier shocks, and stock caps.
- [stage-4-planting.md](stage-4-planting.md) — work-order variety validation, seed-lot consumption, and settlement into stands.
- [stage-5-stewardship.md](stage-5-stewardship.md) — refuge-share compliance, cleanout hours, saved-trait audit blocks, and recovery.
- [stage-6-soil-interaction.md](stage-6-soil-interaction.md) — class multipliers, lime staleness, compaction uplift, and stone damage.
- [stage-7-profit.md](stage-7-profit.md) — four full 365-day profit comparisons and whether selection pays.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.

## Severity legend

- **Critical** — makes a profitable season impossible for the persona regardless of play; blocks the strategy outright.
- **High** — silently zeroes yield or hides the core decision input; the variety edge cannot be exercised correctly.
- **Medium** — degraded information, advisory-only mechanics, or a recovery/comparability gap; a workaround may exist.
- **Low** — minor discoverability gap.
- **still-open** — carried from current-state context; needs external economic data or a product decision.
