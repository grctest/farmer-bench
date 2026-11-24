# Findings and fixes — manure and nutrient-plan farmer (v4)

Severity-ranked, v3 IDs retained. Every v3 finding was re-opened against current source; v1/v2/v3 fixes were consulted and re-verified. Status is v4 status. Runtime limit: source- and regression-test-verified; no new fixed-seed probe was run.

Severity: **Critical** = core strategy unreachable; **High** = crash/major loss; **Medium** = misleading or unenforced rule; **Low** = advisory/marginal; **Info** = verified working. Status: **FIXED** = closed by applied post-v3 work; **PARTIAL** = publication/sub-item closed but headline goal unmet; **still-open** = re-confirmed present; **NEW**/**REGRESSED** = none here.

---

## F1 — Critical — still-open (design/data) — MMP threshold remains unreachable

**Current evidence.** `MMP_ANIMAL_UNIT_THRESHOLD = 500` (`src/farmbench/engine/manure-management.ts:11`), `mmpRequired = effectiveAnimalUnits > 500` (`:102`), and the standard opening still pins `STARTING_FACILITIES_BY_CONFIG.standard` to `facility_swine_finisher_small` + `facility_apiary_yard` (`:56-66`). `manureManagementStatus` falls back to those defaults when `extendedSystems.compliance.manureFacilities` is unset (`:73-76`), and no public tool writes that seam. The state invariant also requires filings with `animalUnitCapacity <= 500` to be invalid (`engine/state/manure-invariants.ts:204-205`), so a sub-threshold filing cannot be created. **Fix (unchanged from v3):** raise the opening facility design capacity above 500 AU, lower the threshold, or add a tool that registers a compliance design-capacity record. Do not rely on buying a herd — capital and caps make it infeasible.

## F2 — High — FIXED — Large adult-herd purchase no longer crashes the tick

**Current evidence.** Adult purchases now use the shared birth-date helpers `purchaseBirthDate`/`normalizeGeneticsBirthDate` (`engine/livestock-cohorts.ts`), verified by `tests/unit/engine/v3-livestock-fixes.test.ts:53-91` and `tests/unit/tools/v3-crossfile-livestock.test.ts:38-58` (adult feedlot purchase: valid `bornYearIndex`, `daysSinceBirth >= 450`, invariants pass). The v3 3,000-adult-layer crash is closed. **Fix:** none; keep the regression.

## F3 — Medium — still-open — Storage registration is still free

**Current evidence.** `registerManureFacility` returns `data: { id: facilityId, costCents: 0 }` and posts no ledger entry (`engine/manure-storage.ts:212`). **Exact fix:** price by kind/capacity and post through the existing `pay()` helper (`manure-storage.ts:120-167`), or correct `lat.md/environmental-systems.md` to say "adds a bounded facility record".

## F4 — Medium — still-open (partial) — Provider schema still omits required args

**Current evidence.** The `apply_manure` description now enumerates `manure_kg`, `application_method`, `hours_to_incorporation`, `water_class`, setback and winter-rule inputs (`tools/registry/manure.ts:635-640`), but the tool defines no explicit `inputSchema` and the shared fallback keys still omit the handler's required arguments (only generic keys such as `water_class` appear in `tools/input-schema-fallbacks.ts:132`). **Exact fix:** hand-write `inputSchema` for `apply_manure` or extend `TOOL_ARG_KEYS_BY_NAME` plus `REQUIRED_TOOL_ARGS`; add a schema test that every required handler arg is advertised.

## F5 — Medium — still-open — Setbacks still read static field state

**Current evidence.** `apply_manure` passes `field.distanceToWaterM/distanceToWellM/distanceToHouseM` into `manureSetbackCheck` rather than agent-controlled arguments (`tools/registry/manure.ts:465-481` in v3; current handler still derives from field state). Seed-1 fields carry no distances, so setback checks default to true. **Exact fix:** accept optional distance args with field defaults and publish them in `buildObservation`/`get_field_status`.

## F6 — Medium — still-open — Cadence enforcement still unconfigured

**Current evidence.** `manureManagementStatus` echoes constant cadence values and still reports `annualUpdateEnforcement: 'unconfigured'` (`engine/manure-management.ts:152`) and `constructionPermitEnforcement: 'unconfigured'` (`:165`); the per-year helpers remain local. **Exact fix:** compute live due flags from stored last-update years, block updates until samples/P-Index are current, and add overdue penalties to `sweepMmpDeadlines`.

## F7 — Medium — still-open — Export pricing still flat and uneconomic

**Current evidence.** `haulManure` still uses `revenueCents = sell ? Math.round(kg * 1.2) : 0` (`engine/manure-storage.ts:357`) while catalog manure price is higher and freight is charged per km/load (`:355-356`). Haul lot ids are now deduplicated via `uniqueNoticeId` (`:385-390`), which closes a collision risk but not the economics. **Exact fix:** share one catalog price path for `manage_manure sell` and `sell_bulk_lot`; calibrate bulk freight.

## F8 — Low — still-open — Split winter rule still opt-in

**Current evidence.** The calibrated liquid-CFO snow/frozen split is still described as optional inputs (`tools/registry/manure.ts:640`); without them the legacy calendar ban applies to every manure type. **Exact fix:** derive AU capacity from `manureManagementStatus` and snow/frozen from weather when args are absent.

## F9 — Low — still-open — Observation still thin

**Current evidence.** `buildObservation` composes `manureAlerts(state)` (`engine/observe-views.ts:1778`), but those alerts remain fill/cured only; there is no MMP threshold/fee-due/ban-window alert naming `get_mmp_status`/`file_report`, and no manure profit opportunity. **Exact fix:** add MMP obligation alerts and a bounded opportunity.

## F10 — Low — still-open — Two accumulators remain

**Current evidence.** Storage fill is generated nightly from per-head rates while applications debit a separate `herd.manureKg` pool (`engine/manure-storage.ts`, `engine/automation-effects.ts:238-262`); the two can diverge when feed/water collapse. **Exact fix:** reconcile onto one manure ledger or label the seam provisional.

## F11 — Info — verified working — Physical mechanics settle real state

`manage_manure register/status/haul/sell/pile/turn/apply` are exposed (`tools/registry/manure-storage.ts`); nightly fill, overflow fine+notice, compost cure, finished-compost soil amendment, `apply_manure` nutrient derivation/violations and invariant validation remain wired. Benchmark profitability is now fixed (`docs/reference/scripted-year-baseline.json:16-44`), but does not make the MMP branch reachable.

---

## v3 findings now closed by applied fixes

- **F2** (High) — adult-purchase birth date normalized; large-herd Night crash closed.
- Incidental hardening: haul lot ids deduplicated with `uniqueNoticeId`; published profitability flags verified bidirectionally against recomputed profit (2/3 profitable, seed 1 unprofitable — cross-cutting, not an MMP unlock).

## Re-scan after the later landed change set

Re-checked every still-open finding against the subsequent commit. **No additional finding was demonstrably closed:** the MMP threshold is still 500 AU with the same opening facilities (`engine/manure-management.ts:11,56-66,102`); registration still returns `costCents: 0` (`engine/manure-storage.ts:212`); export revenue is still flat `kg * 1.2` (`manure-storage.ts:357`); cadence enforcement still reports `'unconfigured'` (`manure-management.ts:152,165`); and the stale winter/setback/observation gaps persist. **New caveat:** bulk-manure sale now has a lien-release gate (`tools/registry/manure.ts:53` returns `SALE_REQUIRES_LIEN_RELEASE`), an extra precondition on export that does not change the flat-price or threshold findings. Profitability is PARTIAL (truthful flags, seed 1 unprofitable), not FIXED.

## Recommended fix order

1. F1 — unlock the entire compliance persona (design/data decision).
2. F4/F5 — make application callable and setback decisions real.
3. F3/F7 — give storage and export real tradeoffs.
4. F6/F8/F9/F10 — enforce and advertise the compliance surface; preserve all verified working mechanics with their regressions.
