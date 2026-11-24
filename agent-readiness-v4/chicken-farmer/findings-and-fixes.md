# Findings and fixes — chicken farmer (v4)

Severity-ranked, with exact file/symbol-level fixes. Every v3 finding marked `still-open`, `NEW`, or `FIXED`-with-residual was re-opened against current source; no probe result is claimed in v4 ("source-verified, runtime not re-probed" throughout). v3 CF numbers are retained. **Status is v4 status.**

Severity: **Critical** = core action unusable, crash, or money mis-settlement; **High** = blocks a correct/profitable poultry year or corrupts a core production mechanic; **Medium** = survivable drift/calibration gap; **Low** = minor contract/documentation drift. Status: **FIXED** = verified closed by applied post-v3 work; **PARTIAL** = publication/sub-item closed but outcome still short (e.g. seed 1 unprofitable); **still-open** = re-confirmed present; **NEW**/**REGRESSED** = first raised or re-broken in v4 (none here).

---

## CF-18 — High — still-open — Registering a mature layer flock zeroes egg output

**Current evidence.** `src/farmbench/engine/poultry.ts#registerPoultryCycle:98-119` still opts a herd in with `batches: []` (`:113`). `src/farmbench/engine/poultry.ts#layerProductionFactor:375-386` returns `{layingHead: 0, multiplier: 0}` when no batch has `phase === 'laying'`. The only assignment of `phase: 'laying'` remains in the rearing→lay transition driven by `advanceLayerProgramNight` (`poultry.ts:389`+), which requires a hatch (21 d, `advanceHatcheryNight:172`) plus 126 d of rearing (`placeChicks:239`). The live tick applies the zero factor to every registered layer herd. Source-verified, runtime not re-probed.

**Exact fix.** In `registerPoultryCycle` (`poultry.ts:98-119`), seed a `laying` batch from live mature layer head when `batches` is empty (`birdCount: herd.head`, `photoperiodHours: 14`, `shellQualityPct: 96`, placement day = current day). Alternatively add a full-output fallback in `layerProductionFactor` for a registered layer herd with no batches, applying the zero case only once a batch exists but is not laying. Add a regression that a registered opening flock lays near the unregistered rate.

## CF-15 — Medium — PARTIAL — Benchmark flags verified; seed 1 remains unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json` attempts seed 1/2/3: `profitCents` −478,835 / +945,707 / +1,469,650, with `profitable: false` on seed 1 and `true` on seeds 2–3 (2/3 profitable, seed 1 unprofitable). `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 now only defines the threshold for the published `profitable` flag; `:40-55` fails closed when a published flag disagrees with recomputed profit, in both directions. `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. `README.md:3` states the reference is profitable on seeds 2–3 and unprofitable on seed 1. Source/artifact-verified, runtime not re-probed.

**Why PARTIAL, not FIXED.** The basis for v4's original FIXED verdict — "all seeds profitable with an enforced floor" — no longer holds: seed 1 is honestly flagged unprofitable, and no layer-pure profit band exists. Only the truthful publication/flag-checking half of CF-15 is closed.

**Caveat.** This is the whole-farm scripted driver (custom-work income included); a layer-pure profit figure was not re-probed. **Fix:** none at benchmark level; if persona-pure profit matters, publish a dedicated layer-only reference band.

## CF-19 — Low — still-open — Reserves mortality helpers are superseded stubs

**Current evidence.** `lat.md/nutrient-herd-detail.md#Reserves and mortality` still documents `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts`) and `reserveCoverageDays` as the live path; the only caller of `dailyMortality` is `src/farmbench/engine/livestock.ts#mortalityCheck:149`, explicitly labelled a superseded stub at `src/farmbench/engine/livestock-tick.ts:3-5`. Live mortality uses the tick's discipline/cohort/disease/thermal terms.

**Exact fix.** Import and use `dailyMortality` in `advanceHerdForTick`, or remove the stale re-export and rewrite `lat.md/nutrient-herd-detail.md` to cite the live expression.

## CF-20 — Low — still-open — Text argument cheat-sheet omits poultry/sale keys

**Current evidence.** `src/farmbench/providers/prompt.ts#CORE_TOOL_ARGUMENTS:117` still lists only a small core vocabulary (`manage_livestock`, `order_input`, …); no `manage_poultry`, `buy_livestock`, `sell_product`, `process_livestock` or `send_to_processing`. `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` covers tool-native callers, so impact is convenience only.

**Exact fix.** Add `manage_poultry: ['action','herdId','eggs','batchId','hours']`, `buy_livestock: ['speciesId','headCount']`, `sell_product: ['product','qty']`, `process_livestock: ['herdId','headCount','product']`, `send_to_processing: ['species','headCount']` to `CORE_TOOL_ARGUMENTS`.

## CF-21 — Low — still-open — `lat.md` prose drift

**Current evidence.** `lat.md/livestock.md:41` still says `advanceLayerProgramNight` "applies photoperiod and molt multipliers to accrued egg units" (false since CF-9). `lat.md/tool-catalog.md#Field and animals` still omits `poultryToolEntries`/`predationToolEntries`; the prompt names `manage_species_detail` while the shipped tool is `register_species_detail` (`src/farmbench/tools/registry/species-husbandry.ts`).

**Exact fix.** Parent-agent edit to `lat.md/livestock.md`, `lat.md/tool-catalog.md` and `prompts/01-chicken-farmer.md`; out of write scope here.

## CF-11 residual — Low — still-open — Housing capacity dormant on default farms

**Current evidence.** `src/farmbench/engine/poultry.ts#placeChicks:239` and `src/farmbench/tools/livestock/registry-livestock-sales.ts` call `checkHousingCapacity`, but a default seed-1 opening state has no structures, so the branch never engages.

**Exact fix.** Seed a default coop or emit `enablingTool: 'create_housing'` when no structure is found.

## Fixed paths preserved (v3 FIXED, re-verified where cheap)

CF-1 fallback schemas; CF-2 owner-only Night (`src/farmbench/engine/labor-system.ts#runNightDomainPasses:538`); CF-3 per-head processing payout; CF-4 withdrawal gates; CF-5 `DAILY_COLLECT_PRODUCTS`; CF-6 processed lots; CF-7 genetics cap; CF-8 `uniqueNoticeId:149`; CF-9/CF-10 lay accrual and rearing gating (`poultry.ts:375-386`); CF-12 observation/levers; CF-13 calibrated FCR; CF-14 prompt guidance; CF-16 processor slots; CF-17 shell quality. Additionally, the post-v3 adult-purchase fix (`src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843`) makes any adult-bird buy invariant-safe.

## v3 findings now closed or downgraded by applied fixes

- **CF-15 (one half only)** — published profitability flags are now verified bidirectionally against recomputed profit and `lat.md/validity-evidence.md` is corrected; the finding stays **PARTIAL** because seed 1 remains unprofitable and no layer-pure profit band exists.
- No other v3 `still-open`/`NEW` chicken finding was closed; CF-18/19/20/21 remain open as above.

## Recommended fix order

1. CF-18 (production blackout) — every downstream measurement depends on it.
2. CF-19/CF-20/CF-21/CF-11 residual — advisory drift.
3. Preserve all FIXED paths with their existing regression tests; do not reintroduce the cull-cow, withdrawal, relabel or stored-pool-decay exploits.
