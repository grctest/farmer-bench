# Findings and fixes — integrated two-enterprise farmer (v4)

Severity-ranked, with exact file/symbol-level fixes. Every v3 `still-open`/`NEW`/`PARTIAL` finding was re-opened against current source; no runtime probe result is claimed in v4 ("source-verified, runtime not re-probed" throughout). v3 IDs are retained. **Status is v4 status.**

Severity: **Critical** = loop cannot be expressed/completed; **High** = seam/arbitration/settlement broken or unproven; **Medium** = correctness/legibility gap; **Low** = dead code/advisory/doc drift. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed present (with partial where a sub-item improved); **NEW**/**REGRESSED** = first raised or re-broken in v4 (none here).

---

## IE-16 — Medium — FIXED — Contract hives reserved from owner-field pollination

**Current evidence.** `agronomy` now derives `rentedColonyIds = activePollinationContractColonyIds(state.apiaryContracts, yearIndex, day)` and passes it to `effectiveHives(state.apiary, rentedColonyIds)` (`src/farmbench/engine/agronomy.ts:546-551`; import at `:6`). The v3 double-count (a sold pollination contract still credited the owner's yield) is closed. Source-verified, runtime not re-probed. **Fix:** none; keep a regression that a contracted colony does not raise owner-field yield.

## IE-17 — Low — FIXED — Resume decisions applied at night

**Current evidence.** The night block calls `applyResumeDecisionPlan(working, resumePlan, completedClock)` and assigns `working = applied.state` (`src/farmbench/engine/scheduler/index.ts:1422-1427`), which resumes orders via `resumeWorkOrder`; the v3 "telemetry-only" finding is closed. Source-verified, runtime not re-probed. **Fix:** none.

## IE-8 — High — still-open (partial) — No two-enterprise driver/baseline

**Current evidence — PARTIAL part.** Benchmark profitability is only partly resolved: `docs/reference/scripted-year-baseline.json:16-44` is 2/3 profitable — seed 1 `profitable: false` (−478,835¢), seeds 2–3 `profitable: true` (+945,707/+1,469,650¢). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:13`) only sets the published-flag threshold; `:40-55` fails closed when a flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional checks. Crop sale is wired (dry + deliver before `sell_spot`).

**Current evidence — OPEN.** Only `noop_loop`/`scripted_farm_year` ship; the scripted driver is crop+layer, not a dual-enterprise script, and no two-enterprise baseline is published. Source/artifact-verified, runtime not re-probed.

**Exact fix.** Add two-enterprise drivers with published fixed-seed baselines exercising both sale paths.

## IE-4 — High — still-open (partial) — Livestock chores bypass scheduler

**Current evidence — FIXED.** `capacityResourcesForState` derives slots from live state; `WorkOrderState`/`CreateWorkOrderInput` carry `domain`/`enterpriseId` and `sortWorkOrders` round-robins enterprise queues. **OPEN.** A source search for `createWorkOrder` in `animal-care.ts`, `registry-livestock.ts`, `herd-work.ts`, `species-husbandry.ts` returns nothing: feeding/watering/care/herd-work mutate herd state directly with no capacity cost; `lat.md/scheduler.md` still overstates a "single mutation path." Source-verified, runtime not re-probed.

**Exact fix.** Route main livestock chores through `createWorkOrder` with `domain:'livestock'`, `enterpriseId:<herdId>`, or charge `choreHours` against the same `CapacityResources`; correct the doc claim.

## IE-10 — Medium — still-open — One-tick cross-domain lag

**Current evidence.** `field.trafficable` is written in agronomy but read by the scheduler, which is index 3 before agronomy index 4 in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:26-35`); livestock (5) and apiary (6) run after agronomy. Source-verified, runtime not re-probed.

**Exact fix.** Re-derive `isTrafficable(field.soil)` in the scheduler or move the write into climate; document the unavoidable lag otherwise. Reordering needs a ruleset gate to preserve golden hashes.

## IE-13 — Medium — still-open — Opening not a clean two-enterprise start

**Current evidence.** `src/farmbench/engine/scenario.ts:143-145` seeds `H-001` layer, 60 head; `opening-scenarios.ts` offers only `standard` plus seed-varied test variants, with no two-enterprise opening or divest tool. Source-verified, runtime not re-probed.

**Exact fix.** Add a `two_enterprise` opening (one field + one partner herd, no layers) and expose via run config, or add a `retire_enterprise` tool.

## IE-9 / IE-14 — still-open (partial) — Manure and storage residuals

**Current evidence.** `applyFinishedCompost` routes through `applySoilAmendment` with calibrated N/P/K and a real charge (`src/farmbench/engine/manure-storage.ts:513-562`); `process_livestock` mints cull/carcass lots; `sell_forage` is exposed. **Still open:** `haulManure(sell=true)` credits cash with no lot (a `NOTICE-MANURE-*` is emitted, `:270`) — the newly landed `lienSaleGuard` on bulk manure (`src/farmbench/tools/registry/manure.ts`) protects collateral but does not mint a sale lot; `storedQuantityInStructure`/`storedQuantityByUnit` ignore `productId` (`src/farmbench/engine/storage-logistics.ts:246-270`), and `applyManureToZones` has no production caller. Source-verified, runtime not re-probed.

**Exact fix.** Append a manure lot on sale; add productId filters; wire or delete the zone-manure helper.

## IE-11 / IE-18 — still-open (partial) — Validation gating

**Current evidence.** `autoResumePlan` is called and now applied (IE-17); `setResumeConditions` has a tool; `assertDomainCapabilities` is composed into create/restore; `manage_herd_work trim` completes hoof-trim sessions. **Still open:** full invariant validation is gated `run.validateAlways === true || run.state.clock.phase === 'night'` (`src/farmbench/engine/facade.ts:289`) with `validateAlways` opt-in via `FARMBENCH_VALIDATE=always`. Source-verified, runtime not re-probed.

**Exact fix.** Derive `validateAlways` from run config for multi-domain runs (or always enable for two-enterprise), plus a mid-day cross-domain validation regression.

## IE-19 — Low — still-open — Compost nutrient basis hardcodes beef

**Current evidence.** `applyFinishedCompost` derives nutrients with `speciesId: 'beef_cow_calf'` (`src/farmbench/engine/manure-storage.ts:530`) regardless of the windrow's feedstock herd. Source-verified, runtime not re-probed.

**Exact fix.** Store `speciesId` on the windrow at `pile` time and pass it to `calculateManureNutrients` at `:530`.

## Verified FIXED (re-confirmed)

- **IE-1:** `COMMON_TOOL_ARG_KEYS` carries seam args (`inventoryLotId`, `colonyId`, `hiveCount`, etc.; `src/farmbench/tools/input-schema-fallbacks.ts:279,290,308`).
- **IE-2:** carry-over rebuilds from `working` (`src/farmbench/engine/scheduler/index.ts:1009,1015,1084`).
- **IE-3:** `beef_cow_calf`→`beef_solid_feedlot` manure profile (`src/farmbench/engine/manure-application.ts:99-108`).
- **IE-5:** `homeGrownRationComponents` auto-selected by `feedLivestock`; species-based cover days.
- **IE-6:** honey grade prices the lot and sale (`honeyQualityMultiplier`).
- **IE-7:** graded pollination weather, 15 crops, contract hives now reserved (IE-16).
- **IE-12:** observation `domains`/`capacity` + work-order arbitration fields.
- **IE-15:** `feed` returns `OK` with the hazard in `data`.

---

## v3 findings: now closed / downgraded

- **IE-16** — contract hives excluded from owner-field yield in agronomy.
- **IE-17** — resume decisions applied at night.
- **IE-8 (profitability half) is NOT closed** — seed 1 unprofitable (2/3 profitable), with published flags verified bidirectionally rather than an all-seeds floor; two-enterprise driver still missing.
- No other v3 `still-open`/`NEW` two-enterprise finding was closed; IE-4/IE-10/IE-13/IE-18/IE-19 remain open.

## Recommended fix order

1. IE-4 (chores through scheduler) — the core "two domains share capacity" contract.
2. IE-10 (trafficability lag) and IE-18 (per-tick validation) — correctness of cross-domain ticks.
3. IE-9/IE-14/IE-19 — settlement correctness and dead-code cleanup.
4. IE-8/IE-13 — data/product decisions (driver, opening). Preserve all FIXED seam regressions.
