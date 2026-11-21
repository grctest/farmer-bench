# Findings and fixes — greenhouse / protected high-value crop farmer (v2 re-analysis)

Severity-ranked findings from re-deriving the protected-cultivation strategy end-to-end through the public dispatcher with seed 1. Every "reproduced (v2)" item was executed against the current shipped dispatcher/engine; every "code-confirmed (v2)" item was verified against current source with fresh line numbers. Each v1 finding (G1–G14) is restated with its **current** status and evidence. New findings are G15–G16.

## Severity summary

| ID | Severity | Status (v2) | Finding | v1 → v2 change |
|---|---|---|---|---|
| G1 | Critical | **FIXED** | Protected-yield factor no longer crashes a cropped protected field | was reproduced → fixed |
| G2 | Critical | **STILL OPEN** | `processHarvestLot` zeroes the lot; no graded lot minted → no sale | unchanged |
| G3 | Critical | **FIXED** | Owner-only night loop now advances greenhouse climate/energy | was reproduced → fixed |
| G4 | Critical | **FIXED** | Specialist root-crop harvesters accepted by activation fallback | was reproduced (workaround) → fixed |
| G5 | High | **STILL OPEN** | Structures unaffordable; 50% NAV haircut; no profitable year | unchanged |
| G6 | High | **PARTIAL / still open** | Grade `A` recognized and `sell_spot` pays lot value, but `sell_direct` pays market price; premium blocked by G2 | grade recognition fixed; direct-sale premium open |
| G7 | Medium | **STILL OPEN** | Greenhouse disease factor and under-cover beneficials cosmetic | unchanged |
| G8 | Medium | **STILL OPEN** | Sticky-card count is pure noise, dropped by scout tool | unchanged |
| G9 | Medium | **STILL OPEN** | Frost buffer absent from planting/harvest frost gates | unchanged (reproduced again) |
| G10 | Medium | **STILL OPEN** | Beneficials ignore target pests in yield; scout advice diverges | unchanged |
| G11 | Medium | **STILL OPEN** | No structured protected/postharvest/transplant state in `Observation` | unchanged |
| G12 | Low | **STILL OPEN** | No transplant expiry; bonus never cleared (nursery gating tightened) | partially improved |
| G13 | Low | **STILL OPEN** | Pre-loop cash check; double energy charge; `degreeHours` dead | unchanged |
| G14 | Low | **STILL OPEN** | Dead pest functions; protected invariants split across modules | unchanged |
| G15 | Medium (NEW) | **STILL OPEN** | Protected tools rank >200, outside the text prompt's tool-name slice | new |
| G16 | Low (NEW) | **STILL OPEN** | `lat.md` prose drift on the owner-only night fix / reference-year profitability | new |

---

## G2 — CRITICAL, STILL OPEN — `processHarvestLot` destroys the saleable lot

**Evidence (v2, code-confirmed + reproduced).** `processHarvestLot` mutates the raw inventory lot in place and mints nothing (`src/farmbench/engine/postharvest.ts:227-233`):
```ts
inventory[index] = { ...lot,
  quantity: Math.max(0, lot.quantity - quantityKg),
  valueCents: processedValue + remainingValue,
  grade: profile.grade };
```
The tool exposes no `quantity` argument (`src/farmbench/tools/registry/crop-animal-expansion.ts:86-103`), so the whole lot is always consumed. Seed-1 probe: injected 1,000 kg potato lot → `OK {costCents:25000, premiumCents:17460}`; lot became `{quantity:0, grade:'A', valueCents:114460}`; `sell_direct` → `INVALID_SALE {quantity:0}`. All sale tools require positive quantity (`src/farmbench/tools/registry/market-channels.ts:298-310`, `src/farmbench/engine/markets.ts:400-409`). `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` acknowledges this exact gap.

**Exact fix.** In `src/farmbench/engine/postharvest.ts#processHarvestLot`:
- build `const gradedLot = { id: \`\${lot.id}-GRADED\`, productId: lot.productId, unit: lot.unit, quantity: keptKg, valueCents: processedValue, grade: profile.grade, ...(lot.seedLotId ? { seedLotId: lot.seedLotId } : {}) };`
- set the raw lot's `quantity: lot.quantity - quantityKg` and `valueCents: remainingValue` only (do **not** stamp `grade` or processed value on the raw lot);
- `inventory: [...inventory.slice(0,index), rawLot, gradedLot, ...inventory.slice(index+1)]`;
- return `lotId: gradedLot.id` from the tool (`src/farmbench/tools/registry/crop-animal-expansion.ts:94-102`), and add an optional `quantityKg` arg so partial lots can be processed;
- add a dispatcher-level regression: process then sell the resulting lot via `sell_direct` and `sell_spot`.

## G5 — HIGH, STILL OPEN — Structure capital unaffordable; one-year NAV-destructive; no profitable year

**Evidence (v2).** `costCents = field.acres × capitalCentsPerAcre` (`src/farmbench/engine/protected-cultivation.ts:130-133`); cheapest cold frame $240k on the only 40-acre field vs $100k opening cash; no capital-increasing difficulty tier (`src/farmbench/runner/difficulty.ts:112-143`). Structures enter NAV at 50% resale (`src/farmbench/engine/protected-cultivation.ts:181`, `src/farmbench/engine/postharvest.ts:156-166`). Reference baseline seed-1 `profitCents: -5549834`, 0/3 profitable (`docs/reference/scripted-year-baseline.json`); no profitability floor (`lat.md/validity-evidence.md#Baselines`; `agent-readiness/implementation-status.md:182`). Probe required a 2,000,000,000¢ balanced ledger injection to build a greenhouse — direct evidence of the affordability gate.

**Exact fix.** (1) Price protected structures per structure or per *covered* acres rather than whole-field acres in `buildProtectedStructure` (`src/farmbench/engine/protected-cultivation.ts:130-133`); (2) record full cost in the holding NAV basis and apply `FORCED_LIQUIDATION_HAIRCUTS` (`src/farmbench/engine/scoring.ts`) only on forced liquidation; (3) expose `request_credit equipment_term` as a protected-enterprise lever in `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`; (4) treat the ~$50k/yr fixed-cost shortfall as a separate economics-calibration task needing external data — do not add an arbitrary local constant or a profitability floor until the seeds clear one.

## G6 — HIGH, PARTIAL / STILL OPEN — Grade recognized, but direct-sale premium not paid

**Evidence (v2).** FIXED part: `GRADE_DISCOUNTS` now includes `A: 0`, `B: 0.1`, `C: 0.28`, `grade_1`, `malting`, etc. (`src/farmbench/engine/market-sale-paths.ts:21-36`); `sell_spot` honors settled lot value via `settledLotPriceCents` (`src/farmbench/tools/registry/markets.ts:430-463`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`). OPEN part: `sell_direct`'s produce arm passes a market-derived channel price to `sellSpotLot` (`src/farmbench/tools/registry/market-channels.ts:516-544`) and payout is `paidQuantity × priceCentsPerUnit` (`src/farmbench/engine/markets.ts:410`), ignoring `lot.valueCents`. Probe: grade-`A` lot booked at 3,000 ¢/unit sold at 1,434 ¢/unit on `direct_csa`. Premium is additionally unreachable because of G2.

**Exact fix.** In `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (produce branch near `:516-544`), replace the raw `directSalePriceCents` price with `settledLotPriceCents({ quantity: lot.quantity, valueCents: lot.valueCents, grade: lot.grade, marketPriceCentsPerUnit: channelPrice }).priceCentsPerUnit` before calling `sellSpotLot`; keep caller price args ignored. Add a regression asserting a grade-`A` lot with above-market book value settles above the market quote via `sell_direct`. Update `lat.md/marketing-channels.md#Direct channels` with the realized settlement path.

## G7 — MEDIUM, STILL OPEN — Greenhouse disease factor / beneficials cosmetic

**Evidence (v2).** `greenhouseDiseaseFactor` (`src/farmbench/engine/greenhouse-climate.ts:106-118`) has exactly two references in `src/`: its definition and `manage_greenhouse status` display (`src/farmbench/tools/registry/greenhouse.ts:105-108`). `releaseGreenhouseBeneficials` increments a free uncapped `beneficialReleases` counter that feeds only that factor (`src/farmbench/engine/greenhouse-climate.ts:202-216`). No agronomy/yield code reads either. Probe: `diseaseFactor: 1.1` at 80% humidity appeared in status but had no downstream effect.

**Exact fix.** Wire `greenhouseDiseaseFactor(climate)` into the disease channel of `src/farmbench/engine/agronomy.ts#fieldPestQuality` (e.g. a trailing multiplier when the field has a greenhouse seam), and route the greenhouse `beneficials` action through `src/farmbench/engine/beneficials.ts#releaseBeneficials` so it posts a real cost, is capped, and reaches `beneficialFieldFactor`; otherwise remove the misleading action.

## G8 — MEDIUM, STILL OPEN — Sticky-card scouting not decision-grade

**Evidence (v2).** `scoutGreenhouse` draws `uniform(seed,'imagery',clock.day,'sticky:<fieldId>',0)` and returns `floor(noise * MAX_STICKY_COUNT)` — no hidden pressure field exists (`src/farmbench/engine/greenhouse-climate.ts:172-199`). The tool result drops the count (`src/farmbench/tools/registry/greenhouse.ts:70-80`) and posts no fee (`costCents: 0`). Probe: scout → `{id:'F-001'}`, count `11` only via `status`. The scouting cooldown (`sinceScout < 3`) also blocks a scout 2 days after `enable` (first probe attempt returned `PREREQUISITE`), which is undocumented.

**Exact fix.** Add a seeded hidden under-cover pressure field to the greenhouse seam (dedicated RNG stream), derive the noisy count from it, return `stickyCount` in `manage_greenhouse`'s scout result, post a small scouting fee, and add an alert tying high counts to a beneficial-release lever. Document the 3-day cooldown in the tool description.

## G9 — MEDIUM, STILL OPEN — Frost buffer does not reach the frost gates

**Evidence (v2).** `frostBufferC` (`src/farmbench/engine/protected-cultivation.ts:88-92`) is referenced only at `src/farmbench/engine/agronomy.ts:876` (`frostKillFactor`). `frostPlantingGate` (`src/farmbench/engine/water-rights.ts:625-664`) and `frostHarvestGate` (`src/farmbench/engine/weather.ts:670-704`) take only `{cropId, forecastMinC, override}`. Reproduced twice on seed 1: `plant_transplants` under a greenhouse returned `FROST_RISK` for potato (0.6 °C) and dry bean (−0.8 °C) with `requiresOverride:true`, despite the 4 °C buffer.

**Exact fix.** Add an optional `protectedBufferC` input to both gates and subtract it from `forecastMinC` before the `> 2` / `<= 0` comparisons; pass `frostBufferC(field)` from the planting/harvest work-order creation tools (`src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/tools/registry-work-order-harvest.ts`). Suppress `frost_gate` warnings and the override requirement for covered fields.

## G10 — MEDIUM, STILL OPEN — Beneficial target specificity lost in yield; scout advice diverges

**Evidence (v2).** `beneficialFieldFactor` takes `Math.max` efficacy across active releases and ignores `targetPestIds` (`src/farmbench/engine/beneficials.ts:131-153`); `beneficialSuppression` is pest-specific but report-only (`:156-182`, surfaced at `src/farmbench/tools/registry/field-work.ts:1066`). `scout_field` applies seeded noise (`src/farmbench/tools/registry/field-work.ts:441-466`) without the beneficial factor. The hidden-truth leak is FIXED (`get_advice` strips `truth` at `src/farmbench/tools/registry/info-advice.ts:185`).

**Exact fix.** In `beneficialFieldFactor`, compute suppression per relevant pest guild and return the aggregate (or pass a pest id) instead of a blind max; pass the active factor into `fieldPestQuality` and `scout_field` so loss estimates and treatment advice agree with settlement.

## G11 — MEDIUM, STILL OPEN — No structured protected state in `Observation`

**Evidence (v2).** `src/farmbench/engine/observe.ts#buildObservation` imports greenhouse alerts (`:96`) and spreads them into `allAlerts` (`:703`), but has no `greenhouseClimate`, `protectedStructure`, `postharvest`, `transplant` or `beneficials` view. Probe `get_observation` keys lacked all of these; `opportunities` were four generic levers with no protected/postharvest entry. No `postharvestAlerts` or `transplantAlerts` exist.

**Exact fix.** Add bounded `protected`, `greenhouse`, `postharvest`, `transplant` views to `Observation`/`FieldObservation` in `src/farmbench/engine/observe.ts`, add `postharvestAlerts` for unprocessed lots/exhausted capacity, and add levers for `build_protected_structure`, `manage_greenhouse` and `build_postharvest_line` to `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`.

## G12 — LOW, STILL OPEN — No transplant expiry; bonus never cleared

**Evidence (v2).** `useTransplantBatch` has only a lower bound (`src/farmbench/engine/transplants.ts:180-185`); `TransplantBatchState` has no `readyThroughDay` (`:49-56`). `transplantBonusPct` is written (`:197`) and read (`src/farmbench/engine/crop-completion.ts:460`) but never cleared. **Improvement since v1:** nursery gating now requires an actual `nursery`/`greenhouse` structure (`src/farmbench/engine/transplants.ts:109-114`), so a cold frame no longer qualifies.

**Exact fix.** Add `windowDays` to `TRANSPLANT_CROPS` and `readyThroughDay` to the batch; reject `TRANSPLANT_EXPIRED` past it and add a near-expiry alert. Clear `field.transplantBonusPct` when the bonus is applied at planting completion (`src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`).

## G13 — LOW, STILL OPEN — Pre-loop cash check, double energy, dead degree-hours

**Evidence (v2).** `advanceGreenhouseNight` still guards affordability with `state.finance.cashCents` instead of the accumulating `next` balance (`src/farmbench/engine/greenhouse-climate.ts:143`). Both `advanceProtectedNight` (`src/farmbench/engine/protected-cultivation.ts:196-222`) and `advanceGreenhouseNight` (`src/farmbench/engine/greenhouse-climate.ts:121-169`) charge the same covered field. `degreeHours` accumulates (`:165`) but is never reset or consumed.

**Exact fix.** Change the guard to `next.finance.cashCents >= energy`; consolidate the two energy postings into one documented line (or document them as separate structure + climate services); reset `degreeHours` at year rollover and either consume it in a climate-service effect (`greenhouseDiseaseFactor`/`frostBufferC`) or remove it.

## G14 — LOW, STILL OPEN — Dead pest functions; invariant seam split

**Evidence (v2).** `pestDegreeDayPressure`, `diseaseInfectionPressure`, `economicThresholdPressure`, `pestDailyGrowth` remain without production callers. Protected validations live in `assertExpansionState`/`assertGreenhouseState` (`src/farmbench/engine/state/invariants-extra.ts:91-162,840-862`); `assertAdvancedSystemsState` (`src/farmbench/engine/state/invariants-advanced-systems.ts:212-226`) has none.

**Exact fix.** Wire the pest functions into `fieldPestQuality` or mark them provisional; either move protected validations into `invariants-advanced-systems.ts` or clarify `lat.md/invariants.md` that they live in `invariants-extra.ts`.

## G15 — MEDIUM (NEW), STILL OPEN — Protected tools outside the text prompt's 200-name slice

**Evidence (v2, probe).** At seed 1, `availableTools(session)` has 360 entries. Indices: `manage_greenhouse` 282, `build_postharvest_line` 324, `process_harvest_lot` 325, `get_postharvest_status` 326, `build_protected_structure` 328, `get_protected_structure_status` 330, `raise_transplants` 351, `plant_transplants` 353. The text prompt emits only `.slice(0, 200)` tool names (`src/farmbench/providers/prompt.ts:224-227`), so none of these appear; native tool schemas still expose them (all probe calls succeeded). This is a side effect of the Wave C context-window fix (`agent-readiness/implementation-status.md:149-151`). It matters most for text-only providers, where the strategy is effectively undiscoverable.

**Exact fix.** Replace the raw first-200 truncation with a curated slice that always includes strategy-critical expansion tools (e.g. prioritise `field_work` expansion tools and any tool named by a `visibleProfitOpportunities` lever), or emit a compact second "Expansion tools" line for tools beyond the cap. Keep the total within the 12k-character prompt window.

## G16 — LOW (NEW), STILL OPEN — `lat.md` prose drift

**Evidence (v2).** `lat.md/crops.md#Greenhouse climate and IPM` (final paragraph) still says the nightly call "lives in `src/farmbench/engine/labor-system.ts` behind a `state.labour === undefined` early return, so an owner-only farm never drifts humidity or pays climate energy" — now false (`src/farmbench/engine/labor-system.ts:535-556,595,927`). `lat.md/validity-evidence.md#Baselines` still says "the shipped script is profitable on one of the three seeds" — false per `docs/reference/scripted-year-baseline.json` (0/3). `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` is accurate about the postharvest gap. These are documentation-only; the parent agent owns `lat.md` and this folder does not edit it.

**Exact fix.** Update the two stale paragraphs to reflect `runNightDomainPasses` and the 0/3 reference baseline. Since this audit may not edit `lat.md/`, record the fix for the parent agent.

---

## Fixed in v1, re-verified here (for completeness)

- **G1 (Critical, FIXED):** dual clamp at `src/farmbench/engine/agronomy.ts:854` and `src/farmbench/engine/phenology.ts:448-467`; seed-1 probe grew a potato stand under a greenhouse through six nightly ticks with no `RangeError`.
- **G3 (Critical, FIXED):** `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:535-556`) runs on owner-only farms (`:595`) and hired-labour farms (`:927`); probe showed humidity 70→80, degreeHours 0→24, two greenhouse-energy postings with no hired worker.
- **G4 (Critical, FIXED):** `harvestImplementCoversCrop` accepts `kind:'specialist'` (`src/farmbench/tools/registry-work-order-activation.ts:580-602,758-774`); residual missing `enablingTool` hint only.
- **G6 grade recognition (FIXED):** `GRADE_DISCOUNTS` covers `A/B/C` (`src/farmbench/engine/market-sale-paths.ts:21-36`); direct-sale premium payment still open.
- **Cross-cutting fixes confirmed present:** duplicate-notice ids (`src/farmbench/core/ids.ts#uniqueNoticeId`), fallback schema key merge, tool-surface hygiene, work-order recovery alerts, provider transcript cap, hidden-truth stripping, hidden-truth scout noise, quality/ledger invariant clamps — see `agent-readiness/implementation-status.md` and `CHANGELOG.md`.

## Recommended fix order

1. **G2** — without a saleable graded lot, the postharvest enterprise cannot earn anything (highest leverage, localized engine fix).
2. **G6 direct-sale premium** — without it, even a fixed lot is paid at market price, defeating the grade upgrade.
3. **G9** — stop blocking under-cover planting/harvest with open-field frost logic.
4. **G11 / G15** — make the protected tool chain discoverable and observable to the agent.
5. **G7 / G8 / G10 / G12 / G13** — restore information quality and fence the cosmetic mechanics.
6. **G5** — economics calibration (needs external data; do not fake a profitability floor).
7. **G14 / G16** — hygiene and documentation.

After G2, G6, G9 and G15 land, re-run the seed-1 dispatcher probe and add a `greenhouse_specialty_year` lifecycle driver with a published NAV band before claiming agent readiness.
