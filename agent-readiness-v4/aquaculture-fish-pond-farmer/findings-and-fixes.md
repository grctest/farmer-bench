# Findings and fixes — aquaculture / fish-pond farmer (v4)

Severity-ranked. Every v3 `still-open`, `NEW`, and `FIXED`-with-residual finding was re-opened against current source. A light seed-1 probe checked tool registration and three read tools; full-season probes were not re-run. **All other findings are source-verified, runtime not re-probed**; no probe result is fabricated. v3 IDs are retained; **status is v4 status**.

Severity: **Critical** = persona cannot be profitable; **High** = core mechanic pays nothing/cannot fire/misleads; **Medium** = partial mechanic or dead helper; **Low** = notice/coverage drift. Status: **FIXED** verified closed; **still-open** re-confirmed; **PARTIAL** improvement with residual; **NEW**/**REGRESSED** none in v4.

---

## F1 — Critical — still-open — Negative unit economics (external data)

**Evidence.** `src/farmbench/engine/animal-enterprises.ts:25-31`: `FINGERLING_COST_CENTS = 200`, `FISH_FEED_CENTS_PER_FINGERLING = 100`, `FISH_LB_PER_FINGERLING = 1.5`, `FISH_CENTS_PER_LB = 180`; `stockFishPond` charges 300¢/fish (`:462-474`), `harvestFishPond` yields ≤1.5 lb/fish (`:544-549`), `sellFish` pays 180¢/lb (`:687`). Gross margin = 1.5 × 180 − 300 = **−30¢ per fingerling**. Source-verified, runtime not re-probed.

**Exact fix.** Reprice at `:27-31` (e.g. `FISH_CENTS_PER_LB >= 200`, recommend 210–240) or lower input costs / raise yield per fish; export `pondGrossMarginCentsPerFingerling()` and assert `> 0` in a regression; add a calibration band through `src/farmbench/validity/calibration.ts#evaluateCalibrationBand`. Requires an external-data/product decision, not an arbitrary local constant.

## F7 — Medium — still-open — Prices are engine constants, not catalog data (external data)

**Evidence.** All pond economics remain module constants at `src/farmbench/engine/animal-enterprises.ts:25-45`; no fish/aquaculture rows exist in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`, `source-register.ts#SOURCE_REGISTER`, or `catalog/data/**`. `get_fish_pond_status` publishes the constants (`src/farmbench/tools/registry/crop-animal-expansion.ts:520-528`). Source-verified, runtime not re-probed.

**Exact fix.** Add `src/farmbench/catalog/data/livestock/aquaculture.json`, load it in `src/farmbench/catalog/loader.ts#loadCatalogBundle`, add register rows, and inject loaded values into the pond functions.

## F2 — Critical — PARTIAL — Pond discoverability

**Evidence.** FIXED part: `build_fish_pond` returns `pondId` and `enablingTool:'stock_fish_pond'`, `get_fish_pond_status` is registered (light probe: `true`), a pond profit lever exists (`src/farmbench/engine/profit-opportunities.ts`), observation exposes a `ponds` view (`src/farmbench/engine/observe.ts:253`), and the opportunity slice widened to 8 with a reserved persona slot (`observe.ts:10-29`). Remaining: `get_enterprise_status` returns only diversified/energy/decommission/offerings (`src/farmbench/tools/registry/diversification.ts:337-365`) — no aquaculture field. Source-verified, runtime not re-probed.

**Exact fix.** Add `aquaculture` plus published economics to `get_enterprise_status` data; raise the pond lever relevance above always-available levers.

## F5 — Medium — still-open — No `cropStand` conflict check

**Evidence.** `buildFishPond` (`src/farmbench/engine/animal-enterprises.ts:368-391`) refuses occupied fields and duplicate ponds but never checks `field.cropStand`, so a pond can be built over a standing crop and agronomy will freeze it. Source-verified, runtime not re-probed.

**Exact fix.** Reject `field.cropStand !== undefined` in `buildFishPond`; add an `aquacultureUse` seam validated in `src/farmbench/engine/state/invariants-extra.ts:163-177`.

## N4 — Medium — still-open — `advance_aquaculture_night` uncallable

**Evidence.** The tool is registered with `phase:'N'` (`src/farmbench/tools/registry/crop-animal-expansion.ts:589-593`; light probe: `true`), but night is non-interactive and `invokeToolCore` rejects non-read mutations with `PHASE_NOT_ALLOWED`. Growth is already advanced by the wired tick system (`src/farmbench/engine/systems.ts:116`). Source-verified + probe-registered, runtime invocation not re-probed.

**Exact fix.** Remove the tool entry or convert it to a read-only `*` status call documenting automatic night advancement.

## N5 — Medium — still-open — Pro-forma harvest work order and dangling enabling tool

**Evidence.** `createFishHarvestWorkOrder` (`src/farmbench/engine/animal-enterprises.ts:228`) records an order and `harvestFishPond` flips it complete with no machine/operator/crew/wage posting; three rejection paths name `enablingTool:'start_fish_harvest_work_order'` (`:534,545`), which light probe confirmed is **not** registered. Source-verified, runtime not re-probed.

**Exact fix.** Register a `start_fish_harvest_work_order` wrapper or point hints at `harvest_fish_pond`; require an activated order with bound resources and posted labor.

## N7 — Medium — PARTIAL — Care cost posted; water/power gates absent

**Evidence.** FIXED part: `POND_CARE_COST_CENTS = 500` (`src/farmbench/engine/animal-enterprises.ts:37`) is charged in `careForFishPond` (`:621,637`). Remaining: `POND_WATER_L_PER_ACRE_DAY` (`:45`) is written nightly (`:341`) but never checked against `state.water`/`state.power`, and the season window is notice-only. Source-verified, runtime not re-probed.

**Exact fix.** Consume water and gate on power availability in `advanceAquacultureNight`; expose the care cost through `get_fish_pond_status.economics`.

## N8 — Low — still-open — Season chain unregistered

**Evidence.** `AQUACULTURE_SEASON_CHAIN` (`src/farmbench/engine/lifecycle-chains.ts:318`) exists and its notices are emitted (`src/farmbench/engine/animal-enterprises.ts:306`), but it is absent from `LIFECYCLE_CHAINS` (`:416-422`), so its duties are not covered. Source-verified, runtime not re-probed.

**Exact fix.** Add `AQUACULTURE_SEASON_CHAIN` to `LIFECYCLE_CHAINS` and enforce the season constants in build/stock/harvest or relabel them as notice days.

## N9 — Low — still-open — Driver polls wrong surface

**Evidence.** The `aquaculture_year` driver runs `runPhaseLoop` with `[{name:'get_enterprise_status',args:{}}]` (`src/farmbench/runner/lifecycle-drivers.ts:883-888`), which has no pond data. Source-verified, runtime not re-probed.

**Exact fix.** Poll `get_fish_pond_status` (and optionally build/stock/care) and assert pond fields in `tests/unit/agent-readiness-wave-h.test.ts`.

---

## F3 — High — FIXED — Full-capital NAV for pond build

**Current evidence.** `buildFishPond` sets `resaleValueCents: capitalCents` (`src/farmbench/engine/animal-enterprises.ts:426`); `scoreFarmRun` sums structure resale into NAV; forced-liquidation haircut remains the sole discount. Source-verified, runtime not re-probed.

## F6 — Medium — FIXED — Unique fish-lot ids

**Current evidence.** `harvestFishPond` mints `uniqueNoticeId('FISH-${pondId}-...', state.inventory)` (`src/farmbench/engine/animal-enterprises.ts`). Source-verified, runtime not re-probed.

## F8 — High — PARTIAL — Whole-farm flags verified; seed 1 unprofitable, no pond-only reference

**Current evidence.** `docs/reference/scripted-year-baseline.json` records seed 1 at −478,835¢ (`profitable:false`) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 sets only the published-flag threshold, and `:40-49` fails closed when a published flag disagrees with recomputed profit. No `scripted_fish_year` driver or pond baseline exists; the `aquaculture_year` driver is miswired (N9). Seed 1 remains unprofitable.

## N1 / N2 — FIXED — Remediation coverage, domain and status tool

**Current evidence.** `CHANGELOG.md` records aquaculture reachability/fish-pond tools; `advanceAquacultureNight` is a canonical tick system (`src/farmbench/engine/systems.ts:116`, `tick.ts:34`); `activeDomains` pushes `'aquaculture'` (`src/farmbench/engine/active-domains.ts:31-32,88-96`); `get_fish_pond_status` is registered (probe: `true`).

## N3 — Medium — FIXED — `manage_fish_pond` schema exposes `pondId`

**Current evidence.** `src/farmbench/tools/input-schema-fallbacks.json` now includes `"manage_fish_pond":["action","pondId"]` and a `get_fish_pond_status` entry, so a native caller can target a pond. Source-verified, runtime not re-probed.

## N6 — Medium — FIXED — Grade reaches cash

**Current evidence.** `harvestFishPond` bakes the grade multiplier into `valueCents` (`src/farmbench/engine/animal-enterprises.ts:557-559,584-585`), and `sellFish` prices consumed lots from `lot.valueCents / lot.quantity` (`:706,713`) rather than the flat constant. Source-verified, runtime not re-probed.

---

## v3 findings now closed by applied fixes

- **N3** — `manage_fish_pond` provider schema includes `pondId`.
- **N6** — grade/settled value reaches cash at sale.
- **N7** (cost half) — pond husbandry care posts a real cost.
- **F8** (whole-farm half) — PARTIAL: published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no pond-specific reference.
- **New caveat** — fish sales require lien release (`SALE_REQUIRES_LIEN_RELEASE`, `src/farmbench/tools/registry/crop-animal-expansion.ts:506-514`); recorded in stage 6.

## Recommended fix order

1. F1/F7 — external-data calibration of fish price/cost and catalog registration (the persona's defining blocker).
2. N4/N5 — remove or fix uncallable/uncoverable tools and the harvest work order.
3. F2/F5/N7-water/N8/N9 — discoverability, field-conflict and lifecycle coverage.
4. Preserve all FIXED paths and their regression tests; keep pond-free runs data-gated and hash-identical.
