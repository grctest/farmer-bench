# Findings and fixes — fish-pond farmer (v2 re-analysis)

Severity-ranked findings with exact file/symbol-level fixes. Evidence is from the fixed-seed (`seed: '1'`) dispatcher probes described in [README.md](README.md), plus line-by-line verification of current source.

**Headline verdict for v2:** every v1 finding is **still open**. The seven remediation passes in `agent-readiness/implementation-status.md` and the green 2,791-test suite never touched the aquaculture enterprise: a source-wide search finds fish code in only three files (`engine/animal-enterprises.ts`, `tools/registry/crop-animal-expansion.ts`, `engine/state/invariants-extra.ts`). The v1 "Bottom line" is therefore still accurate as of this re-analysis, but it is re-derived below from current code, not copied.

| ID | Severity | Current status | Finding |
|---|---|---|---|
| F1 | Critical | still-open | Unit economics negative: 300¢ cost vs 270¢ revenue per fingerling |
| F2 | Critical | still-open | Enterprise undiscoverable; build result omits `pondId` |
| F3 | High | still-open | Pond capital booked at 50%, an immediate NAV penalty |
| F4 | High | still-open | No nightly growth/viability system, no labor/work-order, no fish health/water/feed tools, no quantity/season gates |
| F5 | Medium | still-open | No land/field requirement; cap only in a late global invariant; no rejection guidance |
| F6 | Medium | still-open | Duplicate fish-lot ids on repeat same-year harvests |
| F7 | Medium | still-open | Prices are engine constants, not catalog/provisional/source-registered data |
| F8 | High | still-open | No profitable pond-only reference; fixed overhead dominates |
| N1 | High | still-open (NEW) | All seven remediation passes skipped aquaculture; the sole fish test is happy-path only |
| N2 | Medium | still-open (NEW) | No `aquaculture` active domain and no fish read/status tool |

---

## F1 — Critical: negative unit economics (v1 F1, STILL OPEN)

**Current evidence.** `src/farmbench/engine/animal-enterprises.ts:18-23`: `FINGERLING_COST_CENTS = 200`, `FISH_FEED_CENTS_PER_FINGERLING = 100`, `FISH_LB_PER_FINGERLING = 1.5`, `FISH_CENTS_PER_LB = 180` — all unchanged from v1. `stockFishPond` charges `fingerlings × 300¢` (`:224-225`); `harvestFishPond` mints `fingerlings × 1.5 lb` (`:282`); `sellFish` pays `quantityLb × 180¢` (`:343`). Gross margin = `1.5 × 180 − 300 = −30¢` per fingerling. Probe: stocking 100 fish cost 30,000¢ and the 150 lb sale returned 27,000¢.

**Impact.** No stocking quantity, pond size, or season can be profitable. Every additional fingerling strictly reduces NAV.

**Fix.**
1. Reprice in `src/farmbench/engine/animal-enterprises.ts:18-23`: set `FISH_CENTS_PER_LB` to ≥ 200 (recommend 210–240), or reduce `FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING`, or raise `FISH_LB_PER_FINGERLING`. Keep the values in one catalog-backed table (see F7).
2. Export `pondGrossMarginCentsPerFingerling()` from `animal-enterprises.ts` returning `FISH_LB_PER_FINGERLING * FISH_CENTS_PER_LB - (FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING)`, and assert it is positive in `tests/unit/engine/crop-animal-expansion.test.ts` (next to the existing fish test at `:307-333`).
3. Add a calibration band via `[[src/farmbench/validity/calibration.ts#evaluateCalibrationBand]]` so a future price regression fails `check`.

---

## F2 — Critical: undiscoverable enterprise and missing `pondId` (v1 F2, STILL OPEN)

**Current evidence.**
- `[[src/farmbench/tools/registry/diversification.ts#diversificationToolEntries]]` result at `src/farmbench/tools/registry/diversification.ts:171-182` still returns only `diversified` and `offerings`. Probe `dataKeys = ['diversified','offerings']`.
- `[[src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES]]` (`src/farmbench/engine/profit-opportunities.ts:15-142`) has 21 levers and still no aquaculture entry; `opportunityAvailable` (`:144-185`) has no `case 'pond'`. Probe: no pond lever in `get_profit_levers` or observation `opportunities`; `notices: []`.
- `[[src/farmbench/engine/observe.ts#buildObservation]]` still has no pond field/status/alert (source-wide search confirms no fish reference in `observe.ts`).
- `[[src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries]]` returns only `{ acres: result.quantity }` for `build_fish_pond` (`src/farmbench/tools/registry/crop-animal-expansion.ts:349`). Probe `data = {"acres":1}`.
- No `get_fish_pond_status` tool exists; `get_inventory`/`get_nav_breakdown` expose no pond id.

**Impact.** The agent cannot learn that fish ponds exist from advertised surfaces, cannot obtain the `pondId` argument required by stock/harvest, and receives no harvest-ready feedback.

**Fix.**
1. Add an `aquaculture` lever to `PROFIT_OPPORTUNITIES` in `src/farmbench/engine/profit-opportunities.ts:15-142`: `{ id: 'pond', label: 'Build and harvest a fish pond', tool: 'build_fish_pond', requires: 'cash for pond capital' }`; add `case 'pond': return state.finance.cashCents > 0;` to `opportunityAvailable`.
2. Extend `get_enterprise_status` in `src/farmbench/tools/registry/diversification.ts:171-182` with `aquaculture: state.extendedSystems?.aquaculture ?? { ponds: [] }` and the published economics.
3. Change `build_fish_pond` result data at `src/farmbench/tools/registry/crop-animal-expansion.ts:349` to `{ acres, pondId: result.state.extendedSystems?.aquaculture?.ponds.at(-1)?.id }`.
4. Add a `get_fish_pond_status` tool in `src/farmbench/tools/registry/crop-animal-expansion.ts` returning id, acres, fingerlings, `daysGrowing`, `daysRemaining`, `harvestReady`.
5. Add a `ponds` view and pond alerts to `buildObservation` (`src/farmbench/engine/observe.ts`), mirroring `readiness`/`herdCare`.
6. Surface the economics through a read tool and catalog data (F7).

---

## F3 — High: punitive capital/NAV treatment (v1 F3, STILL OPEN)

**Current evidence.** `src/farmbench/engine/animal-enterprises.ts:161,194` — `capitalCents = acres × 400_000`, `resaleValueCents = Math.round(capitalCents * 0.5)`. `[[src/farmbench/engine/scoring.ts#collectRawSums]]` sums `structure.resaleValueCents` (`src/farmbench/engine/scoring.ts:115-116`) and `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` (`:252`). Probe: 1-acre build moved NAV 27,486,000¢ → 27,286,000¢ (−200,000¢) on day 1. Comparable diversified structures use `0.6` (`src/farmbench/engine/diversified-enterprises.ts:339,455`) and carry annual revenue.

**Impact.** Entering the enterprise immediately destroys $2,000/acre of holding NAV before any biological return, with a further haircut under liquidation.

**Fix.**
1. In `buildFishPond` (`src/farmbench/engine/animal-enterprises.ts:194`), set `resaleValueCents: capitalCents` for the holding mark, or introduce a documented `POND_DEPRECIATION_PCT` (e.g., 10%/year) instead of a flat 50%.
2. Keep `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` (`src/farmbench/engine/scoring.ts:252`) as the only forced-liquidation discount (per `lat.md/scoring.md#NAV and outcomes`).
3. Add a scoring test asserting a build alone is NAV-neutral on the holding basis.

---

## F4 — High: incomplete lifecycle mechanics (v1 F4, STILL OPEN)

**Current evidence.**
- No `advanceAquacultureNight` exists; fish appears in `src/` only in `animal-enterprises.ts`, `crop-animal-expansion.ts`, and `invariants-extra.ts:163-177`. No entry in `[[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]]` or `[[src/farmbench/engine/systems.ts#createStandardSystems]]`. Wave A's owner-only night-pass helper (`implementation-status.md`, lines 108-111) lists 15 other domains, not ponds.
- `harvestFishPond` (`src/farmbench/engine/animal-enterprises.ts:259-315`) is a synchronous conversion with no work order, crew check, wage posting, or capacity — contrary to `lat.md/scheduler.md#Work orders`.
- No cap on `fingerlings` in `stockFishPond` (`:207-257`); only `MAX_FISH_PONDS` is checked, and only in `src/farmbench/engine/state/invariants-extra.ts:163-166`.
- No water/power/season checks in build, stock, or harvest; no mortality, feed consumption, water quality, or weather effects. Source search finds **no fish health/water/feed tool**. Probe: all skipped growth days were `quiet_day_hint` with no pond notice.

**Impact.** The 120-day window requires nothing from the agent and models nothing. Yield is a constant `1.5 lb/fingerling`, so effort cannot improve outcomes; the agent has no reason to check in and no way to intervene.

**Fix.**
1. Implement `advanceAquacultureNight(state, clock, seed)` in `src/farmbench/engine/animal-enterprises.ts`: consume feed/water/power, apply seeded weather and mortality, advance `growthProgress`, emit notices. Wire into `CANONICAL_SYSTEM_ORDER`/`createStandardSystems` additively so pond-free runs stay bit-identical (`lat.md/design-decisions.md#Realism behind data presence`).
2. Add published constants `MAX_FINGERLINGS_PER_ACRE`, `POND_WATER_REQUIREMENT_LPM`, `POND_SEASON_START_DAY/END_DAY`, `FISH_MORTALITY_RATE`, enforced in `stockFishPond`/`advanceAquacultureNight` with explicit codes.
3. Route `harvest_fish_pond` through a work order (or charge published labor and check crew capacity) so it obeys `lat.md/scheduler.md#Work orders`; add `workOrderId`/`enablingTool` to its result like `[[src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder]]`.
4. Derive yield from pond acres, stocking density, accumulated growth, viability, and weather; derive grade instead of hard-coded `'A'` (`src/farmbench/engine/animal-enterprises.ts:297`).

---

## F5 — Medium: no land/field requirement, late cap enforcement, no rejection guidance (v1 F5, STILL OPEN)

**Current evidence.** `buildFishPond(state, acres, clock)` (`src/farmbench/engine/animal-enterprises.ts:152-157`) never reads `state.fields`; the tool schema has no `fieldId`. `MAX_FISH_PONDS = 20` (`:26`) is used only by `assertExpansionState` (`src/farmbench/engine/state/invariants-extra.ts:163-166`), not the builder. `INSUFFICIENT_FUNDS`/`VALIDATION_ERROR` results carry no `enablingTool` (`src/farmbench/engine/animal-enterprises.ts:158-164`).

**Impact.** Ponds can occupy no land, overlap crop ground, exceed the intended count before a late invariant failure, and offer no recovery hint when cash is short.

**Fix.**
1. Change the signature to `buildFishPond(state, fieldId, acres, clock)` and require an owned field with no `energyUse`/`enterpriseUse`; mark it `aquacultureUse` so `[[src/farmbench/engine/agronomy.ts#createAgronomySystem]]` skips it (mirroring `field.energyUse`).
2. Add `fieldId`/`field_id` to the `build_fish_pond` schema in `src/farmbench/tools/input-schema-fallbacks.json`.
3. Check `ponds.length >= MAX_FISH_PONDS` inside `buildFishPond`, returning `POND_LIMIT_REACHED`.
4. Add `enablingTool: 'borrow_operating_line'` (or `request_credit`) to `INSUFFICIENT_FUNDS` results in build and stock (`lat.md/tool-domains.md#Work-order tools`).

---

## F6 — Medium: duplicate fish-lot ids on repeat cycles (v1 F6, STILL OPEN)

**Current evidence.** `src/farmbench/engine/animal-enterprises.ts:292` mints `id: FISH-${pondId}-${clock.yearIndex}`. Re-stocking is allowed after harvest (`:300-312` clears `fingerlings`), so a second same-year harvest creates a second lot with the identical id. **v2 probe:** two unsold same-year harvests produced exactly two inventory lots both named `FISH-POND-0-1-0`, with `harnessErrors = 0` — the duplicate is accepted silently.

**Impact.** Violates the id-uniqueness discipline in `lat.md/invariants.md#Invariant hub`; breaks `create_inventory_lot` in `[[src/farmbench/engine/effects.ts#applyEffects]]`, lot lookups in bin-entry/processing, and dry-run state comparison.

**Fix.**
1. Make the lot id unique: `` id: `FISH-${pondId}-${clock.yearIndex}-${pond.stockedDay ?? clock.day}` `` or use `[[src/farmbench/core/ids.ts#createId]]`.
2. Add an inventory-lot id uniqueness check to `[[src/farmbench/engine/state/invariants.ts#assertStateInvariants]]` alongside the existing id collections.
3. Add a regression test in `tests/unit/engine/crop-animal-expansion.test.ts` performing two same-year harvests and asserting distinct lot ids.

---

## F7 — Medium: prices are not catalog/provisional data (v1 F7, STILL OPEN)

**Current evidence.** `src/farmbench/engine/animal-enterprises.ts:18-23` defines all pond economics as module constants. `[[src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER]]`, `[[src/farmbench/catalog/source-register.ts#SOURCE_REGISTER]]`, and all `src/farmbench/catalog/data/**/*.json` contain **no fish/aquaculture/pond entry** (source-wide search confirms). `lat.md/catalog-domains.md#Registers and realism data` and `lat.md/livestock-systems.md#Routine procedures` describe them as provisional/published.

**Impact.** Price changes are invisible to catalog hashing/provenance (`lat.md/catalog.md#Catalog bundle`) and comparability checks; the agent has no read-only price source. The docs' claim of catalog-backed provisional prices is inaccurate.

**Fix.**
1. Add `src/farmbench/catalog/data/livestock/aquaculture.json` (or `markets/aquaculture.json`) with capital/acre, fingerling cost, feed cost, growth days, lb/fingerling, and $/lb; load it via a loader in `src/farmbench/catalog/` and include it in `loadCatalogBundle`.
2. Add matching rows to `PROVISIONAL_REGISTER` and `SOURCE_REGISTER`.
3. Pass loaded values into `buildFishPond`/`stockFishPond`/`harvestFishPond`/`sellFish` (or an injected pricers object) instead of importing module constants, so catalog edits flow through the hashed bundle.
4. Update `lat.md/livestock-systems.md#Routine procedures` and `lat.md/tool-catalog.md#Crop and animal expansion` only after the implementation lands, keeping docs a snapshot of current behavior.

---

## F8 — High: no viable pond-only reference; overhead dominates (v1 F8, STILL OPEN)

**Current evidence.** Probe `seed: '1'`, single cycle: opening NAV 27,486,000¢, terminal NAV 21,866,864¢ at absolute day 365, profit −5,619,136¢ (`profitable: false`, 0 harness errors). No-op control same seed −5,406,308¢. `README.md` and `lat.md/validity-evidence.md#Baselines` state no profitability floor is enforced because shipped economics do not clear one. No `scripted_fish_year` driver or fish baseline exists.

**Impact.** Even after F1–F7 are fixed, a single 1-acre pond cannot absorb the ~$54k/year fixed household/obligation drain. There is no published baseline to measure agentic progress for this persona.

**Fix.**
1. After F1/F3, add a deterministic `scripted_fish_year` driver alongside `[[src/farmbench/runner/scripted.ts#runScriptedFarmYear]]` and publish a fixed-seed baseline like `docs/reference/scripted-year-baseline.json`, regenerated by a `reference:fish` script.
2. Add a `check-fish-year.ts` script asserting positive pond-cycle profit for fixed seeds once calibrated, mirroring `scripts/check-reference-year.ts`.
3. Decide and document whether a pond-only farm is meant to clear fixed overhead. If yes, scale pond revenue (price/yield/capital) or provide a scenario/difficulty that reduces fixed charges; if no, describe the persona as a bounded side-enterprise and scope the readiness gate accordingly.
4. Add an end-to-end test in `tests/integration` driving the full cycle through `invokeTool` and asserting `scoreFarmRun(...).profitable === true` on the chosen fixed seed.

---

## N1 — High: remediation passes never touched aquaculture (NEW, STILL OPEN)

**Evidence.** `agent-readiness/implementation-status.md` documents seven passes (Tier 0, Waves A–C, economics/hygiene, final validity) with dozens of named fixes; none names fish, pond, or aquaculture. A source-wide search for `fish|aquaculture|pond` in `src/farmbench/**/*.ts` returns matches in only three files: `engine/animal-enterprises.ts`, `tools/registry/crop-animal-expansion.ts`, and `engine/state/invariants-extra.ts:163-177`. The only fish test, `tests/unit/engine/crop-animal-expansion.test.ts:307-333` (spec `lat.md/tests/unit-engine.md#crop and animal expansion`), checks a single happy-path cycle (build → stock → early rejection → mature harvest → sale) with generous starting cash; it never asserts positive margin, discovery, unique lot ids, or a profitable 365-day score. The 2,791-test green suite therefore provides no regression protection for the persona's actual failure modes.

**Impact.** The shared "most v1 findings FIXED" assumption does not hold here. Shipping readiness for this persona requires explicitly adding aquaculture to the remediation scope and adding negative/economic tests, not relying on generic passes.

**Fix.**
1. Add aquaculture-specific regressions to `tests/unit/engine/crop-animal-expansion.test.ts`: positive `pondGrossMarginCentsPerFingerling`, two unsold same-year harvests with distinct lot ids, and a `get_profit_levers`/observation check that a pond lever is advertised.
2. Add an integration probe (fixed seed) asserting the pond lever appears in discovery, `build_fish_pond` returns `pondId`, and `scoreFarmRun(...).profitable === true` after calibration.
3. Record the aquaculture fixes explicitly in `CHANGELOG.md` and `agent-readiness/implementation-status.md` so a future v3 re-analysis can mark them FIXED.

---

## N2 — Medium: no `aquaculture` active domain and no fish read/status tool (NEW, STILL OPEN)

**Evidence.** Prompt §4 asks to verify `[[src/farmbench/engine/active-domains.ts#hasDomain]]`, `[[src/farmbench/engine/active-domains.ts#activeDomains]]`, and `[[src/farmbench/engine/active-domains.ts#domainCapabilityMap]]`. In `src/farmbench/engine/active-domains.ts:11-32,46-94` these cover livestock, apiary, machinery, storage, manure, and extendedSystems — but **no `aquaculture` domain or capability entry**, even though `lat.md/state-model.md#Active domains` says optional enterprises activate from state presence. There is also no `get_fish_pond_status` tool and no pond view in observation (F2). The backend seam (`extendedSystems.aquaculture.ponds`) is created by `buildFishPond` (`src/farmbench/engine/animal-enterprises.ts:197-202`) and validated in `invariants-extra.ts:163-177`, but never surfaced as an active domain.

**Impact.** The pond seam is a "ghost" enterprise: it exists in state and invariants but is absent from the domain/capability layer the design docs say drives enterprise activation. Agents and tools that query active domains cannot detect a live pond, reinforcing F2.

**Fix.**
1. In `activeDomains` (`src/farmbench/engine/active-domains.ts:11-32`), add: `if ((state.extendedSystems?.aquaculture?.ponds.length ?? 0) > 0) domains.push('aquaculture');`.
2. Add an `aquaculture` `DomainCapability` entry to `domainCapabilityMap` (`:46-94`) keyed on the same presence check, with a note distinguishing absent from misconfigured state.
3. Add the `get_fish_pond_status` read tool (F2 fix #4) and wire `hasDomain(state, 'aquaculture')` to any future fish tools that need an availability predicate.

---

## Verification checklist for a fix

- `bun run check` (lint, types, architecture, catalog, tests) passes.
- A `seed: '1'` dispatcher probe reports: `get_enterprise_status` includes aquaculture, `get_profit_levers` includes the pond lever, `build_fish_pond` returns `pondId`, a harvest-ready alert appears by day 121, two same-year harvests yield distinct lot ids, and `scoreFarmRun(...).profitCents > 0` at day 365.
- `lat check` passes after any `lat.md/` documentation updates.
