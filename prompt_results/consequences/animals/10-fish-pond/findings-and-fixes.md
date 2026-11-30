# Findings and fixes — fish pond

Severity follows the shared contract: Critical (state corruption/harness crash/money mint/core-loop blocker), High (major missing consequence, exploitable bypass, material valuation failure), Medium (partial mechanic, hidden state, agent friction), Low (localized schema/document drift). Evidence class is **source-verified** for every finding; none was runtime-probed.

## F-01 — No dissolved-oxygen or aeration seam

- **Severity:** High
- **Finding:** `src/farmbench/engine/animal-enterprises.ts#FishPondState` has `waterLPerAcreToday`, `waterDeliveredLToday` and `waterShortagePct` but no dissolved-oxygen or aeration field. `#advanceAquacultureNight` uses `effectiveShortage` as the only water-quality stress; `aeration` occurs only in grain storage (`src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct`). The prompt's oxygen failure chain has no live caller to mutate or observe.
- **Fix:** Add an engine-owned oxygen state field (e.g. `oxygenPct`) advanced in `#advanceAquacultureNight` from hot/dry weather and stocking density, clamped and bounded like `healthPct`; add a paid `aerate_fish_pond` tool calling a new `aerateFishPond` that charges once and restores oxygen, and publish oxygen in `#fishPondStatus` and `get_fish_pond_status`. Keep the seam non-catalog and additive.
- **Positive regression:** `build_fish_pond`/`stock_fish_pond`, then `aerate_fish_pond` on a hot dry Night: assert `oxygenPct` rises within clamp, one `feed` posting, NAV unchanged beyond cash.
- **Negative regression:** Hot/dry Night with no aeration: assert `oxygenPct` falls, `healthPct` and `survivalPct` fall, `POND_OXYGEN_ALERT` observable before the survival floor, disposal debt posted once.

## F-02 — No fish disease state or treatment path

- **Severity:** High
- **Finding:** No `disease`, `pathogen` or treatment identifier exists for ponds anywhere in `src/farmbench/`. `#advanceAquacultureNight` couples only health, ration, water and weather; `#careForFishPond` is generic husbandry. Contagion between ponds is impossible to represent.
- **Fix:** Add a bounded per-pond disease pressure field to `#FishPondState`, an exposure term in `#advanceAquacultureNight` that can pass between ponds sharing a water source, and a paid treatment action routed through `manage_fish_pond` with a `treatment` argument; publish `POND_DISEASE_ALERT` with the affected pond ids and enabling tool.
- **Positive regression:** Treat at first alert: assert health decline slows, one treatment charge, no cross-pond exposure added.
- **Negative regression:** Leave a diseased pond untreated across Nights: assert progression is bounded by the same clamps, spreads only through shared water sources, and reduces `fishGrade` at harvest.

## F-03 — No pond structure failure, repair or replacement

- **Severity:** High
- **Finding:** `src/farmbench/engine/animal-enterprises.ts#buildFishPond` creates a structure with `condition: 100` and `resaleValueCents: capitalCents`; `#harvestFishPond` explicitly retains it. No aquaculture path ever mutates `condition`, and there is no repair/replace tool, so the breakdown and paid-recovery rows of the coverage matrix have no consequence.
- **Fix:** Age or stress pond condition in `#advanceAquacultureNight` (bounded, clamped), mutate the matching `structures[]` entry, and add a paid `repair_fish_pond`/rebuild action that restores condition once per charge; route the write-down through `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`.
- **Positive regression:** Paid repair after drought: assert structure `condition` rises within clamp, one `equipment`/`cash` posting, resale basis restored without minting value.
- **Negative regression:** Repeated neglected Nights: assert condition falls, NAV write-down appears, harvest capacity is refused when condition is below a published floor.

## F-04 — No dedicated fish buyer or processor refusal gate

- **Severity:** High
- **Finding:** `sellFish` is the only fish outlet. `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` is honey-only (called from `registry-livestock-sales.ts`), and no catalog channel accepts `fish` (`isMappedLivestockProduct('fish')` false). A buyer standing, channel capacity or processor condemnation gate for fish is **MISSING**; the prompt requires reporting rather than inventing one.
- **Fix:** If product wants a fish buyer lane, add a fish-specific gate (standing/capacity/condemnation) with a catalog-defined channel and feed it from persisted lot grade and survival; do not transfer the honey gate. Until then document `sellFish` as the sole lawful outlet.
- **Positive regression:** A clean A lot sells through the fish gate at `FISH_GRADE_MULTIPLIER.A` and posts `livestock_sales` once.
- **Negative regression:** A grade C or condemned lot is refused or discounted by the fish gate; no alternate channel or relabel creates premium cash.

## F-05 — Pond notices lack enabling tool, deadline and anti-drop priority

- **Severity:** Medium
- **Finding:** `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` emits `POND_WATER_SHORTAGE`, `POND_MORTALITY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE`, `POND_HARVEST_READY` with `id NOTICE-POND-...` and no `enablingTool` or deadline. `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` finds no `POND_*` entry in `NOTICE_TOOL_BY_CODE`, and `#salesAlertEnablingTool` only matches ids starting `pond:` (the state-derived harvest_ready/health alerts). `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES` (100) then treats pond notices as passive and can drop them.
- **Fix:** Map the five `POND_*` codes in `NOTICE_TOOL_BY_CODE` to `manage_fish_pond`/`harvest_fish_pond`, add a `dueDay` to the notice payload, and give actionable pond notices priority in the 100-notice slice.
- **Positive regression:** Drought Night: assert `POND_WATER_SHORTAGE` carries the pond id, litres, a deadline and `enablingTool`, and survives a 100-notice crowd.
- **Negative regression:** With notices at cap, assert the water/mortality notice is retained and the agent can reach `manage_fish_pond` before the survival floor.

## F-06 — Care retries double-charge and double-heal

- **Severity:** Medium
- **Finding:** `src/farmbench/engine/animal-enterprises.ts#careForFishPond` posts `POND_CARE_COST_CENTS (500)` and adds `+10` health on every call; no per-pond/per-day stamp or idempotency key exists. Replaying the same tool call charges twice and heals twice, violating "charged once".
- **Fix:** Stamp `lastCareYearIndex`/`lastCareDay` before applying and refuse `ALREADY_CARED` for the same pond/day (or accept an idempotency key at the registry layer), while keeping distinct days chargeable.
- **Positive regression:** Two care calls on different days: assert two postings and two bounded health gains.
- **Negative regression:** Duplicate same-day call: assert `ALREADY_CARED`, unchanged ledger/health, no second `NOTICE-POND-CARE`.

## F-07 — Fish-sale lien guard keyed on caller-supplied `lotId`

- **Severity:** Medium
- **Finding:** `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 607-618 call `src/farmbench/engine/lender.ts#lienSaleGuard` with `requestedLot` from the caller's `lotId`/`lot_id`, defaulting to `'fish'` only when absent. `sellFish` then sells all fish lots regardless of that id, so a pledged fish lot could be checked under an unrelated id.
- **Fix:** Derive the collateral id from the fish lots actually being sold (their ids and productId `'fish'`) and check every lot, ignoring caller-supplied `lotId` for the gate.
- **Positive regression:** Unpledged fish lot: `sell_fish` clears the guard and posts revenue once.
- **Negative regression:** Pledged fish lot with no release, caller passes an unrelated `lotId`: assert `SALE_REQUIRES_LIEN_RELEASE` and no `livestock_sales` posting.

## F-08 — No fire or feed/chemical spill consequence for ponds

- **Severity:** Medium
- **Finding:** No pond-fire or spill state or tool exists; `#careForFishPond` posts feed cost but does not persist any feed/chemical mass that could leak into water. The failure matrix's fire/spill rows cannot be exercised for fish.
- **Fix:** Add bounded `feedOnSiteLb`/`contaminationPct` fields to `#FishPondState`, a spill containment action with cleanup cost, and a cured water-quality effect in `#advanceAquacultureNight`; keep residue (`POND_RESIDUE_LB_PER_FISH`) as the distinct post-harvest nutrient seam.
- **Positive regression:** Contain a spill: assert contamination drops, one cleanup posting, water shortage/health adjusts once.
- **Negative regression:** Uncontained feed spill: assert contamination persists into the lot, sale refusal or discount follows persisted truth, no caller relabel clears it.

## F-09 — `DEAD_FISH_NOT_SALEABLE` guard unreachable in normal flow

- **Severity:** Low
- **Finding:** `#harvestFishPond` emits grades only `A`/`B`/`C`, so the `lot.grade.toLowerCase() === 'dead'` branch in `#sellFish` (lines 1005-1018) cannot be reached by any public action. Dead fish instead vanish as reduced `fingerlings` plus the 5-cent disposal posting. The refusal is a sound defensive check but not a produced consequence.
- **Fix:** Either persist a condemned `FISH-<...>` lot when mass mortality crosses a published threshold (with the same disposal posting) or document the guard as defensive-only and rely on `NO_SURVIVORS`/`INSUFFICIENT_INVENTORY` as the live refusals.
- **Positive regression:** Harvest with survivors: grade A/B/C lot, sale succeeds at the graded quote.
- **Negative regression:** Inject a `dead`-graded fish lot through the documented path: assert `DEAD_FISH_NOT_SALEABLE`, no cash mint, no relabel outlet.

## F-10 — Fish symbols absent from public engine barrel and API manifest

- **Severity:** Low
- **Finding:** `src/farmbench/public/engine.ts` has no re-export of `animal-enterprises.ts`, and `src/farmbench/api-manifest.json` contains no fish/aquaculture entries. The consequence tools still work through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, but public API consumers cannot import `#FishPondState`, `#fishGrade` or `#advanceAquacultureNight` by the published barrel.
- **Fix:** Re-export the fish constants/helpers from `src/farmbench/public/engine.ts` and regenerate the manifest with `scripts/generate-api-manifest.ts`, keeping the additive guarantee.
- **Positive regression:** Import `#fishGrade`/`#FishPondState` from the public barrel and assert the manifest lists them.
- **Negative regression:** A pond-free standard run stays byte-identical after the re-export.

## Verified as current (not findings)

- `fish` is not an `ANIMAL_ID`: `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` and `#ClosedAnimalIdSchema` reject it; pond/lot ids are generated from persisted state, never invented.
- `#FISH_GRADE_MULTIPLIER` (A 1.1/B 1/C 0.85) is distinct from `src/farmbench/engine/market-sale-paths.ts#GRADE_MULTIPLIERS`, and `buyerChannelGate` is honey-only.
- Season gate `[60,330]` (`src/farmbench/engine/lifecycle-chains.ts#POND_SEASON_START_DAY`/`#POND_SEASON_END_DAY`), 500 fingerlings/acre cap, integer fingerlings/quantity checks and active-work-order harvest are live and coded.
- Night settlement is unconditional (`src/farmbench/engine/systems.ts#createAquacultureSystem`) and additive for pond-free runs; health floor 30, survival floor 40 and growth cap 120 are intentional clamps, not silent resets.
- `computeNav`, `forcedLiquidationNav` and `scoreFarmRun` re-price persisted lots and structures; no fish-lot duplication path was found in sale or replay.
- The catalog `fish-cents-per-lb` row (500, `src/farmbench/catalog/provisional.ts`) is the committed price authority; `#fishProvisionalPrice` reports `source: 'catalog'` when bound.
