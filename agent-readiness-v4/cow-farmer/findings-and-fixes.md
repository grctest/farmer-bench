# Findings and fixes — cow farmer (v4)

Severity-ranked with exact file/symbol fixes. Every v3 finding marked `still-open`, `NEW` or `FIXED`-with-residual was re-opened against current source. No probe was run in v4 — all claims are "source-verified, runtime not re-probed". v3 IDs retained; **status is v4 status**.

Severity: **Critical** blocks a season/core loop; **High** advertised capability dead or misleading; **Medium** partial/dead mechanics; **Low** schema/doc drift. Status: **FIXED** verified closed by applied work; **PARTIAL** / **mostly FIXED** headline closed, sub-item open (e.g. only publication truthful, seed 1 unprofitable); **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

---

## N4 — Critical — FIXED — `adult:true` birth-year crash

**Current evidence.** `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843-852` computes `ordinal = yearIndex*365 + day - max(0,ageDays)`, clamps `bornYearIndex = max(0, floor(ordinal/365))` and `bornDay = clamp(rawDay,1,365)`. `src/farmbench/tools/livestock/registry-livestock-sales.ts:1200-1213` uses it for every purchased head, so `assertGeneticsRecord`/`optionalDate` in `src/farmbench/engine/state/invariants-advanced-systems.ts` no longer reject a year-0 adult purchase. Source-verified. **Fix:** none; keep a one-tick regression (buy adult → `end_phase` → no throw).

## F7/F19 — High — still-open — Processor fees, standstill and movement certificates bypassed

**Current evidence.** `src/farmbench/tools/registry/markets.ts` enforces quarantine, withdrawal, per-head gates, welfare/transport and `processorDeliveryUsage` (`:979`, `:1168-1169`) but contains no auction fee/commission/yardage, `arrivalStandstill`, `issueMovementCertificate` or `appendHerdMovement` on the primary sale path; those live only in `src/farmbench/tools/livestock/registry-livestock-depth.ts`. `sellLivestockProduct` also skips certificate/standstill checks.

**Exact fix.** Delegate `send_to_processing` to the `processor_delivery` depth path (or call the fee/standstill/movement helpers directly), make `manageProcessorQueue` report `processorDeliveryUsage`, and add certificate + standstill checks to both primary sale tools.

## F6 — High — still-open — No beef-cow/dairy-cow growth curves

**Current evidence.** `GROWTH_SPECIES = ['feedlot','swine','broiler']` in `src/farmbench/engine/livestock.ts`; the tick applies calibrated feed-conversion gain only for those (`src/farmbench/engine/livestock-tick.ts:726-731`). Feedlot carcass payout remains a 14-day receivable (`markets.ts`).

**Exact fix.** Add cow growth curves via `weightAtAgeKg` for all detail levels and calibrate purchase price vs carcass price/dressing share.

## F12 — Medium — still-open — Starvation mortality effectively disabled

**Current evidence.** `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts`) is reachable only through `src/farmbench/engine/livestock.ts#mortalityCheck:149`, explicitly a superseded stub at `src/farmbench/engine/livestock-tick.ts:3-5`. Live mortality uses cohort/thermal/disease/condition terms. `rollupCohortHungerThirst` has no callers.

**Exact fix.** Feed `feedSufficiency` into the live tick rate and call the rollup (or delete the stub and update `lat.md/nutrient-herd-detail.md`).

## F13 — Medium — still-open — Vaccine fridge cold chain cosmetic

**Current evidence.** `src/farmbench/engine/herd-work.ts#vaccineEfficacy:363` is read only by tool displays; `vaccinateHerd`/`advanceHerdDisease` ignore it.

**Exact fix.** Multiply vaccine coverage by efficacy in both functions.

## F17 — Medium — still-open — MMP unreachable and invisible

**Current evidence.** `src/farmbench/engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD:11` = 500 AU, unreachable within cattle head caps; no MMP alert in observation; `manage_manure register` writes storage facilities rather than `compliance.manureFacilities` (`:74`).

**Exact fix.** Scale/lower the threshold, add an MMP alert, add a compliance-facility writer.

## F5 — High — mostly FIXED — Calibrated dairy live; dry-off/peak residuals

**Fixed:** `src/farmbench/engine/dairy-operations.ts#dailyMilkKg` uses `calibratedPeakYieldKg()` (`:53-65`) and Class III/component/SCC settlement (`:403-506`); tank ambient from weather (`src/farmbench/engine/livestock-tick.ts:734-741`). **Open:** `peakYieldKg: 27` still in `registry-livestock-husbandry.ts`/`livestock-cohorts.ts`; tick dry-off uses default 305 rather than `dairyDryOffDue` (`dairy-operations.ts`). **Fix:** replace constant, call calibrated dry-off.

## F3 — Critical — mostly FIXED — Breeding/calving/colostrum live

`buyLivestock` bred/`daysBred` support, once-per-Night `daysSinceBirth` (`livestock-tick.ts:399-401`), 283-day gestation, Night calving with colostrum reserve and lactation reset (`:965-998`), live `parturition` action and `advanceGestation` (`src/farmbench/engine/livestock-breeding.ts`). **Residual:** `COLOSTRUM_WINDOW_DAYS = 1`, second in-year calving unproven; adult route now unblocked by N4 fix. **Fix:** widen grace, name `give_colostrum` in the alert, add two-lactation regression.

## F20 — Medium — still-open — Residue species maps disagree

Fine now posts to ledger (`registry-livestock-sales.ts`); `src/farmbench/engine/food-safety.ts#PRODUCT_RESIDUE_SPECIES` still maps `cull-cow` to two species while `speciesForLivestockProduct` returns one. **Fix:** align maps.

## F21 / F22 / N2 — Medium — still-open; N5 — FIXED with residual

- **F21:** `replacementRate` (`src/farmbench/engine/livestock-genetics.ts`) has no callers; **fix:** wire or delete.
- **F22:** `realism_v1` per-tick cost not re-benchmarked; default `standard` unaffected.
- **N2:** fed-season attrition (20→10 head in v3) not isolated; not re-probed. **Fix:** instrument death notices by cause.
- **N5 — now FIXED with residual:** `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` now exposes `grainLotId` (`:190`), `grainKg` (`:191`), `proteinLotId` (`:192`), `kind` (`:223`), `species` (`:327`), `product` (`:329`) and `quantity` (`:337`), plus `herdId`/`headCount`/`lot_id`, so the v3 "undiscoverable vocabulary" is closed at the schema boundary. **Residual:** `proteinKg`/`task` are not yet keys, and `TOOL_ARG_ALIASES` (`src/farmbench/tools/registry-types.ts:217`) still maps `lot_id -> lotId` rather than `inventoryLotId`; fix those aliases if a legacy caller needs them.

## L4 / L5 / N3 — Low — still-open / not re-audited / largely-resolved

L4: `get_herd_health_status` bare call defaults to first herd; targeting still needs `herdId`. L5: stale-doc drift not re-audited. N3: lactation plateaus at dry-off; production stops (v2 "363 and rising" no longer reproduces).

## Profitability — Medium — PARTIAL

`docs/reference/scripted-year-baseline.json` seed 1/2/3 profits −478,835 / +945,707 / +1,469,650 cents (2/3 profitable, seed 1 unprofitable). `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 now only defines the published-flag threshold; `:40-55` fails closed when a published flag disagrees with recomputed profit in either direction, not when a seed is unprofitable. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks; `README.md:3` mirrors it. Dairy-pure payback not re-probed and no dairy-only band exists — the reason this stays PARTIAL rather than FIXED.

## Fixed paths preserved

F1 integer forage (`src/farmbench/engine/livestock-nutrition.ts:657-668`); F4 all sale aliases; F8 `LIVESTOCK_ONLY_TOOLS` (`src/farmbench/tools/registry.ts`); F10 alerts + herd status; F11/N1 livestock levers; F14 hoof trim; F15 `FEED_PHASES`; F16 grazing (`src/farmbench/tools/registry/housing.ts`); F18 single settlement multiplier; L1 parlor lead time; L2 robot scale 40; L3 weight aliases.

## v3 findings now closed or downgraded by applied fixes

- **N4 (NEW CRITICAL)** — `purchaseBirthDate` clamp in `livestock-cohorts.ts:843` + `registry-livestock-sales.ts:1200`.
- Profitability (publication half only) — `lat.md/validity-evidence.md` now records 2/3 profitable (seed 1 unprofitable) with bidirectional flag checks; the finding stays **PARTIAL** because seed 1 remains unprofitable and no dairy-specific band exists.
- No other v3 still-open cow finding was closed in v4.

## Recommended fix order

1. F7/F19 (processor perimeter) → F6 (cow growth) → F12/F13 (inert health mechanics).
2. F17 (MMP reachability/visibility), F20/F21/F22 (hygiene); N5 is closed at schema level (only `lot_id`/`proteinKg`/`task` aliases remain).
3. Preserve N4 and all FIXED paths with regressions; do not reintroduce the birth-year crash.
