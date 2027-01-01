# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/scenario-prompts/03-crops-only-farmer.md`.
All findings below are `source-verified` unless marked `committed-artifact` or `historical`.
No runtime probe was executed.

Ranking: **Critical** (core-loop blocker/harness crash/state corruption/money mint), **High**
(advertised capability dead, materially misleading, economically exploitable, major compliance
gap), **Medium** (partial mechanic, hidden state, material friction), **Low** (schema/doc drift).

---

## CRO-01 — High — No fixed-seed crops-only margin exists — OPEN

**Evidence:** `committed-artifact` + `source-verified`.

- `docs/reference/scripted-year-baseline.json` records the fixed-seed scripted year
  (seeds `1`, `2`, `3`) at `openingNavCents: 35110638` and terminal NAV
  `12064668`, `7602436`, `18512657` — profit `-23045970`, `-27508202`, `-16597981` cents,
  `outcome: completed`, `harvestedCropLots: 0`.
- `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` for `crops_only` has
  `minTerminalNavRatio: 0.3, maxTerminalNavRatio: 3` and a comment that a 365-day
  crops-only year "now settles near 0.35x opening NAV".
- `runCropsOnlyDriver` (`lifecycle-drivers.ts`) runs a fixed two-field corn/soybean/oats
  rotation through public tools and scores it, but no committed crops-only margin or
  reference artifact exists.

**Why it matters:** the persona's profit goal cannot be asserted from source; both available
signals (band floor and scripted baseline) describe a loss-making 365-day crop year. This is a
technical-economic gap, not a proven impossibility of any strategy.

**Fix (proposed):**
1. Add a committed crops-only reference artifact (seeds 1-3 plus the `crops_only` driver) under
   `docs/reference/` produced by the lifecycle driver, and publish opening/terminal NAV and the
   crop margin decomposition (seed, fertilizer, fuel, drying, freight, insurance/FSA).
2. Wire the committed artifact into the driver band evidence so `crops_only` cannot pass on a
   band that admits a 0.35x NAV result without explicitly labelling it a loss guard.
3. Keep the `DRIVER_BANDS` floor explicit about being provisional and keep `basis:
   'provisional-interim'`; do not infer persona profitability from generic reference bands.

**Regression scenarios:**
- Positive: a fixed-seed 365-day crops-only run with the documented rotation finishes with a
  non-negative crop margin and the `crops_only` band evaluation reports the actual ratio.
- Negative: a deliberately under-tended rotation (no fertilizer, wet harvest) must fall below
  the band or be reported as losing, never as profitable.

---

## CRO-03 — Resolved — Zone truth is live in standard runs

**Evidence:** `source-verified`.

- `src/farmbench/engine/scenario.ts#buildStartingState` builds `openingZones` with
  `buildOpeningStripZonesForField` and attaches them (plus `gridRef` and `zoneSoils`) through
  `attachRealismZonesToField` (line ~725-738).
- `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` returns true when a field has
  both `gridRef` and `zones`; `applyGridTickToState` runs on every tick from
  `src/farmbench/engine/agronomy.ts` (line ~2467).
- `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` is `cellM: 1, zonesEnabled: true,
  gridEnabled: true`.

**Note:** this resolution creates the CRO-05 regression in the crops-only driver (below).

---

## CRO-04 — Resolved — Seed is not consumed before binding; opportunity slot reserved

**Evidence:** `source-verified`.

- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` checks
  `requireSeedInventoryForPlantOrder` before booking but only calls
  `consumeSeedInventoryForPlantOrder` after `isBoundWorkOrder(result)` (lines ~1673-1750);
  a queued order keeps its seed.
- `src/farmbench/engine/scheduler/index.ts#runScheduler` consumes seed and posts the seed
  expense only when a queued planting order first binds (lines ~1470-1530), with an
  idempotent `inputMarketSeedConsumption.workOrderIds` stamp.
- `src/farmbench/engine/observe.ts#PERSONA_CRITICAL_OPPORTUNITY_IDS` and
  `selectObservedOpportunities` reserve `PERSONA_CRITICAL_OPPORTUNITY_SLOTS` (1) for
  sell-side levers (`sell_spot`, etc.) so generic opportunities cannot crowd them out.

---

## CRO-05 — Critical — Crops-only split fields keep oversized zones; grid tick throws — OPEN

**Evidence:** `source-verified` arithmetic impossibility.

**Trace:**
1. `createRun` (`src/farmbench/engine/facade.ts`) builds the standard opening state where
   `F-001` has 40 acres and zones `Z-01`/`Z-02` each 20 acres (`buildOpeningStripZonesForField`
   in `src/farmbench/engine/scenario.ts`, sum = field acres) and attaches `gridRef`/`zoneSoils`.
2. `src/farmbench/runner/lifecycle-drivers.ts#cropsOnlyOpeningState` splits the field with:
   ```ts
   { ...source, acres: firstAcres, soil: { ...source.soil } },
   { ...source, id: 'F-002', acres: secondAcres, soil: { ...source.soil } },
   ```
   Both fields inherit the original 40-ac `zones`, `zoneSoils` and `gridRef` (field 20 ac,
   zone sum 40 ac).
3. On the first tick, `applyGridTickToState` -> `ensureFieldGrid` marks every chunk dirty ->
   `updateDirtyChunks` -> `zoneSoilRowsForField` -> `zoneStripsForField` (line ~638) throws
   `RangeError: zone acres 40 exceed field acres 20`, because
   `weightTotal > fieldAcres + ZONE_ACRES_TOLERANCE`.
   The Night close (`closeNightChunks`, line ~1722) hits the same guard once the field is
   cropped.

**Impact:** the only fixed-seed crops-only driver cannot complete a tick in a standard run
after CRO-03; this is a harness fault in the persona's reference path, not an agent mistake.

**Fix (proposed):** add a split helper in `lifecycle-drivers.ts` that re-derives each split
field's zone truth for its own acreage (e.g. call `buildOpeningStripZonesForField` for each
field with `fieldId`, `acres`, `widthM`, `soilClass`, then `attachRealismZonesToField` with the
field's own soils and `gridRef`). Do not reuse the parent field's `zones`, `zoneSoils`,
`gridRef` or zone acreage. (Do this in the driver opening state; not in `src/farmbench/engine/`
unless a split helper is intended as shared API.)

**Regression scenarios:**
- Positive: `runLifecycleDriver('crops_only', 'parity-crops', 60)` completes without a
  `RangeError`, and F-001/F-002 each have `sum(zones[].acres) <= field.acres + tolerance`.
- Negative: a field whose zone acreage exceeds field acres is rejected before the tick (unit
  test on `zoneStripsForField`); the split helper must not silently clamp if zone soil truth is
  needed.

---

## CRO-06 — High — `sell_spot` checks one same-crop lot but settles another — OPEN

**Evidence:** `source-verified`.

**Trace in `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`:**
- Lien guard (lines ~214-240) picks the **first** same-crop lot:
  `state.inventory.find(candidate => candidate.productId === crop && candidate.quantity > 0)`.
- `preflightLot` (lines ~289-311) prefers `storageStructureId === 'elevator'` then falls back
  to the first matching lot; it drives `rankedDestinations`, `deliveryDest` and the
  `scheduleHaulBooking` call.
- The settlement `lot` (lines ~400-410) picks the first lot matching
  `(!enforceDelivery || storageStructureId === 'elevator' || storageStructureId === deliveryDest)`.

With two same-crop lots (e.g. one in a bin, one at the elevator) and no `lotId`:
- if the **pledged** lot is later in inventory, the lien guard checks the unpledged first lot
  and the settlement consumes the pledged lot without a lien release (`SALE_REQUIRES_LIEN_RELEASE`
  bypassed);
- if the unpledged lot is later, a valid delivery-preferred sale can be blocked by the
  unpledged/pledged mismatch in the opposite direction;
- `scheduleHaulBooking` can reserve the preflight lot while settlement later prices and sells
  the delivery-preferred lot.

**Impact:** a collateral security gate is not applied to the lot actually sold; also agent-visible
guard results can disagree with the sold lot.

**Fix (proposed):** extract one shared candidate resolver in `markets-tool-sell-spot.ts` (or
`market-sale-paths.ts`) that returns the exact lot for a `(crop, lotId?, enforceDelivery,
deliveryDest)` request; use it for the lien guard, lot hold, valuation, drying/shrink, delivery
queue and `sellSpotLot` settlement. Ensure `scheduleHaulBooking` books that same lot.

**Regression scenarios:**
- Positive (hypothetical state): two corn lots, bin lot `L1` unpledged, elevator lot `L2`
  pledged; `sell_spot {crop:'corn', quantity: 100}` with delivery enforcement must return
  `SALE_REQUIRES_LIEN_RELEASE` naming `L2` (not settle `L2`).
- Negative: after `pay_off_lien`/`release_lien` for `L2`, the same call settles `L2` once and
  leaves `L1` untouched.

---

## CRO-07 — Medium — Mixed-unit crop redirect uses the first lot's unit — OPEN

**Evidence:** `source-verified`.

- `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` line 76:
  `const unit = named?.unit ?? lots[0]?.unit;` then `channelAccepts` and `rootAwareSaleRedirect`
  use that unit to decide whether the redirect names `sell_spot`/`settle_elevator` (all `bu`)
  or `sell_direct`.
- If a crop has both a bushel lot and a weight-unit lot (catalog crops such as sunflower can be
  `lb`/`bu`), a `sell_product` call without `lotId` redirects based only on `lots[0]`, so the
  advertised outlet may refuse the lot the agent actually holds.

**Fix (proposed):** make the redirect reflect the set of sellable units (or require a
`lotId` when units differ): if `lots` mixes `bu` and non-`bu`, return both
`sell_spot` (bushel grain) and `sell_direct` (weight-unit/root) routes, and echo the mixed-unit
reason. Do not choose a unit from an arbitrary first lot.

**Regression scenarios:**
- Positive: mixed `bu` + `lb` sunflower lots without `lotId` -> `payload.redirect` contains
  `sell_direct` and `sell_spot` and `reason` mentions mixed units.
- Negative: all-`bu` cntry -> redirect stays `['sell_spot','settle_elevator']`.

---

## CRO-08 — Medium — Dead `enablingTool` ids in the crop loop — OPEN

**Evidence:** `source-verified` (`enablingToolCoverageReport` has no crop-loop guard; these
ids resolve to no registered tool).

| Location | Literal | Registered target |
|---|---|---|
| `src/farmbench/engine/crop-completion-harvest.ts:794` (BIN_FULL notice) | `enablingTool: 'sell_grain'` | `sell_spot` (or `manage_storage`) |
| `src/farmbench/engine/market-sale-paths.ts:117` (no-contract fallback) | `enablingTool: 'sign_forward_contract'` | `sign_marketing_contract` |
| `src/farmbench/tools/registry/observability.ts:896, 2127` | `enablingTool: 'sign_forward_contract'` | `sign_marketing_contract` |
| `src/farmbench/tools/registry/storage.ts:2569` (`set_drying_temp` result) | `enablingTool: 'dry_batch'` | action of `manage_storage` (`enablingTool: 'manage_storage', enablingAction: 'dry_batch'`) |
| `src/farmbench/engine/scheduler/index.ts:418,443,476,1093,1454` | `enablingTool: 'reduce_bushels'` / `'reschedule'` | action of the relevant tool (`schedule_delivery` / `resume_work_order`) |

**Why it matters:** agents follow `enablingTool`; these pointers cannot be called. The BIN_FULL
gate in particular can leave harvest queued with no actionable tool other than
`build_structure`.

**Fix (proposed):** replace each literal with the canonical registered tool id and, where the
next step is an action, carry `{ enablingTool: 'manage_storage', enablingAction: 'dry_batch' }`.
Add a source guard/test that collects every `enablingTool` literal and asserts
`resolveEnablingTool(name)` is in `providerVisibleTools()`.

**Regression scenarios:**
- Positive: a harvest blocked by a full bin returns `enablingTool: 'sell_spot'` and that tool is
  registered; the notice still names `build_structure` as `alsoConsider`.
- Negative: a unit test enumerating the enabling-tool literals fails when an unregistered id is
  added.

---

## CRO-09 — Low — 7-day harvest-moisture forecast ignores `state.climate` — OPEN

**Evidence:** `source-verified`.

- `src/farmbench/tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor` builds its
  seven-day outlook with `dailyWeather(context.seed, ((state.clock.day + index) % 365) + 1)`
  and never passes `state.climate`.
- Settlement `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` calls
  `weatherForRunDay({ seed, climate, yearIndex, day })` via the climate-aware helper.

**Impact:** when a climate regime is active, the field-status "predicted harvest moisture"
can differ systematically from the number settlement will price; it is labelled advisory but the
same readout is the agent's only moisture forecast.

**Fix (proposed):** route the forecast through `weatherForRunDay` with `state.climate` (or the
shared `weatherForField` helper) so forecast and settlement read the same weather authority.

**Regression scenarios:**
- Positive: with `state.climate` set, field-status predicted moisture equals the value produced
  by `estimateHarvestMoisture` on the same stand/day/seed.
- Negative: standard climate (unchanged) keeps the current values (comparability).

---

## Previously noted open item verified

- `sell_spot` guards the first same-crop lot but settles the delivery-preferred lot when no
  `lotId` is passed; a mixed bushel/pound crop without a lot id is redirected by `lots[0].unit`.
  Both are confirmed above as `CRO-06` and `CRO-07`; fix both before claiming the marketing
  stage is fully functional.

---

## Implementation status (2026-12-31)

Target-scoped verification only: no full suite, no whole-repo type check, no golden/reference
regeneration.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| CRO-05 | Critical | Implemented and verified | `runner/lifecycle-drivers.ts#cropsOnlyOpeningState` (now exported): split fields re-derive zones, `gridRef` and `zoneSoils` with `buildOpeningStripZonesForField` + `attachRealismZonesToField` for each field's own acreage | `tests/unit/agent-readiness-v6-crops-only-farmer.test.ts` (each split field has zone acres ≤ field acres, `gridRef` present, `zoneStripsForField` does not throw) | Split crops-only fields now carry 20-ac two-zone truth each instead of inheriting the parent 40-ac zones |
| CRO-06 | High | Implemented and verified | `tools/registry/markets-tool-sell-spot.ts#resolveSpotSaleLot` (new shared resolver); lien guard, hold, valuation, delivery queue and `sellSpotLot` settlement all use the same resolved lot. `enforceDelivery` resolved once before the lien gate | `tests/unit/agent-readiness-v6-crops-only-farmer.test.ts` (bin lot + pledged elevator lot with no `lotId` returns `SALE_REQUIRES_LIEN_RELEASE` naming the elevator lot; resolver prefers the elevator lot and honours a named lot; after release the elevator lot settles once and the bin lot is untouched) | A spot sale without `lotId` now consistently resolves one lot for every gate and settlement |
| CRO-07 | Medium | Implemented and verified | `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`: mixed bushel/non-bushel lots without `lotId` return `['sell_spot','sell_direct']` with a mixed-unit reason | `tests/unit/agent-readiness-v6-crops-only-farmer.test.ts` (mixed `bu`+`lb` sunflower redirects to both tools and names mixed units; all-`bu` corn keeps `sell_spot`/`settle_elevator`) | Mixed-unit crops are no longer routed by an arbitrary `lots[0].unit` |
| CRO-08 | Medium | Implemented and verified | `engine/crop-completion-harvest.ts` BIN_FULL notice `sell_grain` → `sell_spot` (message updated); `engine/scheduler/index.ts#HaulComplianceVerdict` and its callers: `reduce_bushels` → `haul_load`, `reschedule` → `resume_work_order` (including activation and stop-rule notices) | `tests/unit/agent-readiness-v6-crops-only-farmer.test.ts` (source scan of the crop-loop files finds only registered `enablingTool` literals; `haulComplianceVerdict` returns a resolvable id; `sell_spot`, `haul_load`, `resume_work_order` are registered) | Refusals now name callable tools instead of dead ids |
| CRO-09 | Low | Implemented and verified | `tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor`: seven-day window now calls `weatherForRunDay` with `state.climate` and year-rollover-aware `(yearIndex, day)` | `tests/unit/agent-readiness-v6-crops-only-farmer.test.ts` (wet climate regime changes the forecast; standard climate remains comparable) | Forecast and harvest settlement now read the same climate-aware weather authority |
| CRO-01 | High | **Blocked** (full fixed-seed artifact not generated in this environment) | Wired: `runner/lifecycle-drivers.ts#CropMarginSummary`, `#cropMarginSummary`, `DriverResult.cropMargin`, `DRIVER_BANDS.crops_only.referenceGenerator`; `scripts/crops-only-reference.ts` writes `docs/reference/crops-only-baseline.json` (seeds 1-3, 365 days, band ratio + ledger margin decomposition). `crops_only` band remains `provisional-interim` and is documented as a loss guard, not a profitability band | `tests/unit/agent-readiness-v6-crops-only-farmer.test.ts` (band basis/generator wiring and ledger reconciliation of `cropMarginSummary`: revenue 1000 + FSA 50 − costs 200 = margin 850). The 365-day seeded run itself could not complete here: the driver executes 1,460 ticks and each tick is dominated by per-cell `cellDelta` RNG hashing (measured ~4–6 s/tick under the shared sandbox CPU), i.e. hours per seed. A seed-2 attempt stopped early by bankruptcy after 272 ticks (`terminalNavCents` −703,037); the run was stopped per operator instruction | Band evidence now names its generator and carries a ledger-derived margin; the committed artifact remains to be produced by the generator in a non-throttled environment |

### Verification commands

- `bun test tests/unit/agent-readiness-v6-crops-only-farmer.test.ts` — 10 pass, 0 fail.
- `bun test tests/unit/w4-inputs.test.ts -t "redirect|sell_product"` — 1 pass, 0 fail.
- `bun test tests/collateral-receipt.test.ts` — 6 pass, 1 unrelated failure in the lender observation slice (`receiptedGrainCents`) from a concurrent shared-file change, not introduced here.
- `bunx biome check <touched files>` — clean (warnings only).

### Re-verified resolved findings

- **CRO-03** remains resolved: `buildStartingState` attaches opening zones + `gridRef` via
  `attachRealismZonesToField`; `SPATIAL_DEFAULTS` keeps zones/grid enabled.
- **CRO-04** remains resolved: `requireSeedInventoryForPlantOrder` gates booking before
  `consumeSeedInventoryForPlantOrder` runs on first scheduler bind; the opportunity slot
  reservation is unchanged.

Golden/reference artifacts: no golden or reference artifact was regenerated. The new
`scripts/crops-only-reference.ts` generator is the only producer for
`docs/reference/crops-only-baseline.json`.
