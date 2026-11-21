# Forage-and-hay enterprise farmer — agent-readiness v3 (fresh audit)

## Scope

This folder audits whether the **narrow hay/forage enterprise** works end-to-end through FarmBench's public tool surface over one 365-day season, from the perspective of an AI agent using fixed seed `1` and no live model provider. Persona: a hay farmer whose product is standing hay and baled lots, sold for feed or fed to a small home herd. Weather-driven curing, storage spoilage, lab results and a head-day feed budget are in scope. Dairy/beef marketing, grain marketing, home life and succession are out of scope.

This is a **fresh re-analysis against current code**, not a copy of `agent-readiness/` (v1) or `agent-readiness-v2/`. Those folders were read for reference only. Every status below was re-derived from current source and verified with seed-1 dispatcher probes.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md`, with special attention to `lat.md/crops.md#Forage enterprise`, `lat.md/crop-operations.md`, `lat.md/livestock-systems.md#Nutrition and growth`, `lat.md/livestock.md#Herds`, `lat.md/information-programs.md#Physical letters and light triage`, `lat.md/weather.md`, `lat.md/scheduler.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/simulation.md#Phase clock`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`, `lat.md/scoring.md`.
2. Read the v1 and v2 audit folders for this scenario for reference only; re-derived every v1/v2 finding against current source (no v1/v2 line numbers trusted).
3. Traced the named section-4 source files: `src/farmbench/engine/forage.ts`, `src/farmbench/tools/registry-work-order-forage.ts`, `src/farmbench/catalog/equipment.ts` + `equipment.json`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry/inputs.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/letters.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/profit-opportunities.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/catalog/schemas.ts`.
4. Drove the public dispatcher with `createRun({ seed: '1' })`, `createSession`, `invokeTool` and the four-phase/`end_day` cascade. No model provider was invoked. No source, `lat.md/`, or other folder was modified.

## FRESH bottom line (current state)

The forage enterprise is **now physically and economically reachable end-to-end** on seed 1. The three hard blockers from v2 are FIXED: forage work orders activate and settle, `sell_forage` settles hay/silage cash, and the duplicate crop-settlement pass no longer fails forage orders. Storage spoilage now destroys kilograms, lab results resolve with a shared latency constant, and the head-day cover allowance is derived from the winter ration table.

What still breaks NOW:

1. **Lab RFV does not change the sale price (High).** `sell_forage` reads `testedRfv` from the *inventory* lot, but the test result is stored only on the *forage* seam lot; the sale always uses RFV 100 (catalog 18¢/kg). Verified: a lot with `testedRfv: 58` still sold at 18¢/kg, while its book value is 6¢/kg.
2. **Bale work orders can silently no-op (High).** Baling before the windrow is `ready` or salvageable marks the work order `complete`, mints no lot, and emits no notice. Verified: `WO-002.status: 'complete'`, `lots: 0`, windrow still `curing`.
3. **No profitability floor / forage validity scenario (High).** A 365-day seed-1 run with one profitable hay sale (revenue 3,555,936¢) still ends at `profitCents: -985,171` (terminal NAV 25,600,829 vs opening 26,586,000). Fixed household/rent costs are uncalibrated and no forage-only golden scenario exists.
4. **Catalog/stand inconsistencies (Medium).** `grass_hay` and `corn_silage` are published by `FORAGE_CROPS` but absent from `CROP_IDS`, so they cannot be planted; the forage profit lever only fires for a planted forage stand, not the working bare-field mow path.
5. **Low residuals:** activation checks catalog-wide capability rather than owned forage machines (starting fleet owns none); route-labelled `test_forage` has no matching tool; forage lot quantity is not synced after a sale.

## Findings at a glance

Severity legend: **Blocker** = loop cannot complete; **High** = major mechanic wrong/inert or profitability blocked; **Medium** = uncalibrated, misleading or doc mismatch; **Low** = robustness/realism/polish. Status: **FIXED** = verified working now; **still-open** = verified broken now; **NEW** = surfaced in this v3 audit.

| ID | Severity | Status | Summary |
|---|---|---|---|
| S1 (v1/v2) | Blocker | **FIXED** | Forage work orders now activate and complete into windrows; catalog carries forage ops/machines |
| S2 (v1) | Blocker | **FIXED** | `advanceForageNight` runs on owner-only and hired nights via `runNightDomainPasses` |
| S3 (v1/v2) | Blocker | **FIXED** | `sell_forage` settles hay/silage at catalog price with real cash/ledger and lot consumption |
| S4 (v1/v2) | High | **FIXED** | `forage_field` early return in crop-completion; no more `CROP_SETTLEMENT_FAILED`, WOs complete |
| S5 (v1/v2) | High | **FIXED** | Spoilage now consumes `quantityKg` and the linked inventory lot via `consumeInventoryQuantity` |
| S6a (v1/v2) | High | still-open | Lab `testedRfv` changes NAV book value only; `sell_forage` ignores it and sells at base price |
| S6b (v1/v2) | Medium | **FIXED** | Letter `lab_report.dueDays` now imports the shared `FORAGE_TEST_TURNAROUND_DAYS` constant |
| S7 (v2) | Medium | still-open (partial) | `standCanBeCut` added, but two `FORAGE_CROPS` ids remain unplantable and the lever gate misses bare-field mow |
| S8 (v2) | Medium | still-open (partial) | Salvage bale added, but no forecast gate; seed-1 cure never reaches 18% target moisture |
| S9 (v2) | Medium | **FIXED** | Allowance now derived from `dailyForageAllowanceKgPerHead` / winter ration table |
| N1 (v2) | Medium | **FIXED** (residual) | `sell_forage` sells both forage-minted and `manage_pasture`-minted hay lots; two seams remain |
| N2 (v2) | High | still-open | No profitability floor and no forage-specific golden/validity scenario; seed-1 year ends negative |
| S10a (v1/v2) | Medium | **FIXED** | Forage lever + opportunity advertised; fallback schemas express forage args |
| S10b (v2) | Medium | **FIXED** | `manage_forage status` now publishes bands, target moisture, cure advice and lab turnaround |
| N3 (v2) | Low | **FIXED** | `undefined` args are stripped before hashing and rejected with a validation envelope |
| F1 (v3) | High | **NEW** | Bale work order can complete with no lot and no notice when the windrow is not yet salvageable |
| F2 (v3) | Low | **NEW** | Capability gate uses catalog-wide machines; owned fleet has no forage cutter/baler |
| F3 (v3) | Low | **NEW** | `letters.ts` routes to a non-existent `test_forage` tool; lab-report letter is not the test result path |
| F4 (v3) | Low | **NEW** | Forage lot `quantityKg` is not reduced when `sell_forage` consumes the inventory lot |

## Document map

| Stage | File |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Establishment | [stage-2-establishment.md](stage-2-establishment.md) |
| 3. Cutting | [stage-3-cutting.md](stage-3-cutting.md) |
| 4. Curing and baling | [stage-4-curing-and-baling.md](stage-4-curing-and-baling.md) |
| 5. Budget and labs | [stage-5-budget-and-labs.md](stage-5-budget-and-labs.md) |
| 6. Sale / home use | [stage-6-sale-or-feed.md](stage-6-sale-or-feed.md) |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) |
| Ranked findings and exact fixes | [findings-and-fixes.md](findings-and-fixes.md) |
