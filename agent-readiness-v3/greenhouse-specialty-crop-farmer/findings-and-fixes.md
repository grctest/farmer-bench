# Findings and fixes — greenhouse / protected high-value crop farmer (v3 re-analysis)

Severity-ranked findings from re-deriving the protected-cultivation strategy end-to-end through the public dispatcher with seed 1. "Probe (v3)" means executed against the current shipped dispatcher/engine; "code-confirmed (v3)" means verified against current source with fresh line numbers. Every v1 finding (G1–G14) and v2 finding (G15–G16) is restated with its current status and evidence. New v3 findings are G17–G18.

## Severity summary

| ID | Severity | v3 status | Finding | v1 → v2 → v3 |
|---|---|---|---|---|
| G1 | Critical | **FIXED** | Protected-yield factor no longer crashes a cropped protected field | reproduced → fixed → fixed |
| G2 | Critical | **FIXED** | `processHarvestLot` now mints a sellable graded lot | reproduced → open → **fixed** |
| G3 | Critical | **FIXED** | Owner-only night loop advances greenhouse climate/energy | reproduced → fixed → fixed |
| G4 | Critical | **FIXED** | Specialist root-crop lifters accepted by harvest activation | reproduced → fixed → fixed |
| G5 | High | **STILL OPEN** | Structures unaffordable; 50 % NAV haircut; 0/3 profitable seeds | unchanged |
| G6 | High | **FIXED** | `sell_direct` now pays settled lot value; grade `A` recognized | premium open → **fixed** |
| G7 | Medium | **FIXED** | Greenhouse disease factor reaches yield; beneficials paid/capped | cosmetic → **fixed** |
| G8 | Medium | **PARTIAL** | Scout returns count now, but no hidden pressure/fee; cooldown undocumented | unchanged → partial |
| G9 | Medium | **STILL OPEN** | Frost buffer absent from planting/harvest frost gates | reproduced again |
| G10 | Medium | **STILL OPEN** | Beneficials ignore target pests; `scout_field` omits factor | unchanged |
| G11 | Medium | **PARTIAL** | Levers added, but no structured protected/postharvest/transplant views | unchanged → partial |
| G12 | Low | **PARTIAL** | Bonus now consumed/cleared; batches still never expire | open → partial |
| G13 | Low | **STILL OPEN** | Pre-loop cash check; double energy charge; `degreeHours` dead | unchanged |
| G14 | Low | **STILL OPEN** | Dead pest functions; protected invariants split across modules | unchanged |
| G15 | Medium | **FIXED** | Protected tools promoted into the text prompt's visible slice | new → **fixed** |
| G16 | Low | **STILL OPEN** | `lat.md` prose drift (night fix, postharvest fix, profitability) | new → open (expanded) |
| G17 | Medium (NEW) | **NEW / OPEN** | `process_harvest_lot` tool omits engine-minted graded `lotId` | new in v3 |
| G18 | Low (NEW) | **NEW / OPEN** | One processed lot exceeds one direct channel's daily capacity | new in v3 |

---

## FIXED since v2 (re-verified in v3)

### G2 — CRITICAL, FIXED — `processHarvestLot` mints a sellable graded lot

**v1/v2 claim:** the raw lot was mutated in place to `quantity: 0`, no new lot was minted, and no sale tool accepted it (`agent-readiness-v2/.../findings-and-fixes.md#G2`).

**Current evidence (v3, code-confirmed + probe).** [`src/farmbench/engine/postharvest.ts#processHarvestLot`] builds a distinct graded lot at `:228-236`:
```ts
const gradedLot: InventoryLotState = {
  id: `${lot.id}-GRADED`,
  productId: lot.productId, unit: lot.unit,
  quantity: keptKg, valueCents: processedValue, grade: profile.grade,
  ...(lot.seedLotId === undefined ? {} : { seedLotId: lot.seedLotId }),
};
```
and inserts it beside the reduced raw lot at `:242-247`, returning `lotId: gradedLot.id` at `:262`. Note `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` is now stale on this point (G16).

**Probe (v3):** injected 1,000 kg potato lot → `process_harvest_lot OK {costCents:25000, premiumCents:17460}`; inventory became `{id:'LOT-PROBE-1', quantity:0, valueCents:0}` plus `{id:'LOT-PROBE-1-GRADED', quantity:970, grade:'A', valueCents:114460}`; `sell_direct channel=direct_csa quantity=600` → `OK` with `revenueCents:831000`.

**Residual:** G17 (tool does not return `lotId`) and G18 (channel capacity). The engine fix itself is complete.

### G6 — HIGH, FIXED — Direct-sale premium is paid

**Current evidence.** `GRADE_DISCOUNTS` includes `A:0`, `B:0.1`, `C:0.28` (`src/farmbench/engine/market-sale-paths.ts:21-36`). The produce arm of `sell_direct` computes `settledLotPriceCents({quantity:lot.quantity, valueCents:lot.valueCents, grade:lot.grade, marketPriceCentsPerUnit:channelPrice})` at `src/farmbench/tools/registry/market-channels.ts:517-527` and passes that price to `sellSpotLot` at `:541-551`. `settledLotPriceCents` honors a premium-signalled grade's settled value (`market-sale-paths.ts:134-155`). Probe: `priceCentsPerUnit:1385` vs `basePriceCentsPerUnit:1200`.

### G7 — MEDIUM, FIXED — Disease factor and beneficials reach settlement

**Current evidence.** `greenhouseDiseaseFactor` is passed as the trailing `diseaseFactor` to `fieldPestQuality` at `src/farmbench/engine/agronomy.ts:821-823`; `withDisease` divides quality by it at `:270-271`. The greenhouse `beneficials` action calls paid, capped `releaseBeneficials` first (`src/farmbench/tools/registry/greenhouse.ts:90-112`), and `beneficialFieldFactor` feeds `fieldPestQuality` at `agronomy.ts:819`. Probe: `diseaseFactor:1.85` at 95 % humidity; beneficial release `costCents:72000`.

### G15 — MEDIUM (v2 NEW), FIXED — Protected tools discoverable to text providers

**Current evidence.** `src/farmbench/providers/prompt.ts#visibleToolNames` (`:146-177`) promotes `EXPANSION_TOOL_NAMES` (`:147-163`, all eight protected tools) plus `visibleProfitOpportunities` lever tools ahead of the 200-name cut (`MAX_PROMPT_TOOL_NAMES`, `:144`). Probe: raw tool indices are still 304–381 of 388, but the rendered "Available tools:" line contains `manage_greenhouse`, `process_harvest_lot`, and `raise_transplants`.

### G1 / G3 / G4 — CRITICAL, FIXED (already fixed in v2, re-verified)

- **G1:** dual clamp — `src/farmbench/engine/agronomy.ts:885` and `src/farmbench/engine/phenology.ts:448`.
- **G3:** `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`:535-556`) runs at `:595` (owner-only) and `:927` (hired); probe humidity 70→80, degreeHours 0→24, four energy postings over two days.
- **G4:** `harvestImplementCoversCrop` accepts `kind:'specialist'` at `src/farmbench/tools/registry-work-order-activation.ts:805-818`, used at `:626-633` and `:893`.

---

## STILL OPEN / PARTIAL findings

### G5 — HIGH, STILL OPEN — Structure capital unaffordable; no profitable year

**Evidence (v3).** `costCents = Math.max(1, Math.round(field.acres * capitalCentsPerAcre))` (`src/farmbench/engine/protected-cultivation.ts:130-133`); cheapest cold frame $240k on the only 40-acre field versus $100k opening cash (probe `cashCents:10000000`; greenhouse build needed a $2B probe injection). Structures enter NAV at 50 % resale (`:181`); postharvest lines likewise (`src/farmbench/engine/postharvest.ts:157-167`). `docs/reference/scripted-year-baseline.json`: seed 1 `-5634594`, seed 2 `-5100325`, seed 3 `-4928778` (0/3 profitable). `lat.md/validity-evidence.md#Baselines` confirms no profitability floor until external fixed-cost/yield data exists.

**Exact fix.** (1) Price structures per structure or per *covered* acres in `buildProtectedStructure` (`protected-cultivation.ts:130-133`); (2) record full cost in the holding NAV basis and apply `FORCED_LIQUIDATION_HAIRCUTS` (`src/farmbench/engine/scoring.ts`) only on forced liquidation; (3) expose `request_credit equipment_term` as a protected lever in `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`; (4) treat the fixed-cost shortfall as an economics-calibration task with external data — do not add an arbitrary constant or floor.

### G8 — MEDIUM, PARTIAL — Sticky cards not decision-grade

**Evidence.** Count return FIXED: `src/farmbench/tools/registry/greenhouse.ts:75-88` returns `stickyCount`; probe `OK {"stickyCount":11}`. Still open: `scoutGreenhouse` draws `uniform(seed,'imagery',day,'sticky:<field>')` with no hidden pressure field (`src/farmbench/engine/greenhouse-climate.ts:172-199`; seam shape at `src/farmbench/engine/state/field-state.ts:43-52`), posts no fee (`costCents:0`, `greenhouse-climate.ts:197`), and enforces an undocumented 3-day cooldown (`:180-186`; probe day-3 scout returned `PREREQUISITE`).

**Exact fix.** Add a seeded hidden under-cover pressure field on the greenhouse seam (dedicated RNG stream), derive the noisy count from it, post a small scouting fee, emit a high-count → beneficial-release alert, and document the cooldown in the `manage_greenhouse` description.

### G9 — MEDIUM, STILL OPEN — Frost buffer misses the work-order gates

**Evidence.** `frostBufferC` reaches only `frostKillFactor` (`src/farmbench/engine/agronomy.ts:905-908`). `frostPlantingGate` (`src/farmbench/engine/water-rights.ts:640-664`) and `frostHarvestGate` (`src/farmbench/engine/weather.ts:670-704`) accept only `{cropId, forecastMinC, override}`; the work-order tools pass open-field `dailyWeather` with no buffer (`src/farmbench/tools/registry-work-order-planting.ts:688-702`, `src/farmbench/tools/registry-work-order-harvest.ts:216-232`). **Probe (v3):** `plant_field potato` on a greenhouse field → `FROST_RISK {"forecastMinC":-1.8,"failedStandRisk":0.65,"requiresOverride":true}` despite a 4 °C buffer.

**Exact fix.** Add optional `protectedBufferC` to both gates, subtract it from `forecastMinC` before the `> 2` / `<= 0` comparisons, pass `frostBufferC(field)` from the planting/harvest work-order tools (and `plant_transplants`), and suppress `frost_gate` warnings/overrides for covered fields.

### G10 — MEDIUM, STILL OPEN — Beneficial target specificity lost

**Evidence.** `beneficialFieldFactor` takes a blind `Math.max` of efficacy and ignores `targetPestIds` (`src/farmbench/engine/beneficials.ts:131-153`); `beneficialSuppression` is pest-specific but report-only (`:156-182`); `scout_field` applies noise without the factor. The hidden-truth leak in `get_advice` remains fixed (`src/farmbench/tools/registry/info-advice.ts:185`).

**Exact fix.** Compute per-guild suppression in `beneficialFieldFactor` (reuse `beneficialSuppression`) and pass the active factor into `fieldPestQuality` and `scout_field` so advice and settlement agree.

### G11 — MEDIUM, PARTIAL — No structured protected observation

**Evidence.** `visibleProfitOpportunities` now publishes `protected_structure`/`greenhouse`/`postharvest_line` levers (`src/farmbench/engine/profit-opportunities.ts:71-85,417-428`) and `buildObservation` projects them into `opportunities` (`src/farmbench/engine/observe.ts:1142`); `greenhouseAlerts` are in `allAlerts` (`:934`). Still missing: `Observation`/`FieldObservation` have no `protected`, `greenhouse`, `postharvest`, or `transplant` views (`observe.ts:440`), and no `postharvestAlerts`/`transplantAlerts` exist.

**Exact fix.** Add bounded views and alert helpers as described in `stage-1-orientation.md`.

### G12 — LOW, PARTIAL — Transplant expiry only

**Evidence.** FIXED half: `src/farmbench/engine/crop-completion.ts:499-503` reads `priorBonusPct: field.transplantBonusPct`, and `:642-644` destructures the bonus out of the field after application. OPEN half: `TransplantBatchState` has no `readyThroughDay` (`src/farmbench/engine/transplants.ts:49-56`) and `useTransplantBatch` checks only a lower bound (`:180-185`).

**Exact fix.** Add `windowDays` to `TRANSPLANT_CROPS` and `readyThroughDay` to the batch, reject `TRANSPLANT_EXPIRED`, and add a near-expiry alert.

### G13 — LOW, STILL OPEN — Energy/cash hygiene

**Evidence.** `advanceGreenhouseNight` guards on the original `state.finance.cashCents` (`src/farmbench/engine/greenhouse-climate.ts:143`); `advanceProtectedNight` (`src/farmbench/engine/automation.ts:65`) and `advanceGreenhouseNight` (`src/farmbench/engine/labor-system.ts:551`) both charge the same covered field — probe showed four postings over two nights; `degreeHours` accumulates at `greenhouse-climate.ts:165` and is only read by status/invariant.

**Exact fix.** Guard on `next.finance.cashCents`, consolidate or document the two energy lines, and reset/consume `degreeHours`.

### G14 — LOW, STILL OPEN — Dead pest helpers and invariant split

**Evidence.** `pestDegreeDayPressure`, `economicThresholdPressure`, `pestDailyGrowth` have no production callers (`src/farmbench/engine/pests.ts`); `diseaseInfectionPressure` has an internal caller at `:311`. Protected invariant checks live in `src/farmbench/engine/state/invariants-extra.ts:150,840-862` and are wired via `invariants.ts:49,136`, not in `invariants-advanced-systems.ts`.

**Exact fix.** Wire or mark the dead helpers provisional; move protected validators into `invariants-advanced-systems.ts` or clarify `lat.md/invariants.md`.

### G16 — LOW, STILL OPEN — `lat.md` prose drift (expanded)

**Evidence.** Three stale passages: `lat.md/crops.md#Greenhouse climate and IPM` (owner-only night bug — false), `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` (zero-quantity lot — false since G2), and `lat.md/validity-evidence.md#Baselines` ("profitable on one of the three seeds" — false, 0/3). This audit may not edit `lat.md/`; record for the parent agent.

**Exact fix.** Update the three paragraphs to reference `runNightDomainPasses`, the minted graded lot, and the 0/3 reference baseline.

---

## NEW findings (v3)

### G17 — MEDIUM, NEW / OPEN — Processing tool omits the minted graded `lotId`

**Evidence.** `processHarvestLot` returns `lotId` (`src/farmbench/engine/postharvest.ts:262`), but the `process_harvest_lot` tool data at `src/farmbench/tools/registry/crop-animal-expansion.ts:105-113` is only `{costCents, premiumCents}`. Probe: `PROC data {"costCents":25000,"premiumCents":17460}`. An agent cannot target the lot it just created without guessing `${sourceLotId}-GRADED`; this is the discoverability tail of the G2 fix.

**Exact fix.** Add `lotId: result.lotId` (and optionally `quantityKg`, `grade`) to the success `data` in `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` `process_harvest_lot` branch (`:105-113`); add an optional `quantityKg` argument passed through to `processHarvestLot`; add a regression that processes then sells the returned `lotId`.

### G18 — LOW, NEW / OPEN — Processed lot exceeds one direct channel's daily capacity

**Evidence.** `sell_direct channel=direct_csa` on the 970 kg graded lot returned `CAPACITY_EXCEEDED {"requested":970,"remaining":600}` (direct-channel daily cap). The wash/pack line processes up to 4,000 kg/day (`src/farmbench/engine/postharvest.ts:19`), so one day's output cannot clear one direct channel in one day. Selling 600 kg succeeded at 1,385 ¢/unit.

**Exact fix.** Surface remaining channel capacity in `get_postharvest_status`/`get_observation`, and have `CAPACITY_EXCEEDED` data name the alternate `sell_spot`/`settle_elevator` path (`src/farmbench/tools/registry/market-channels.ts`).

---

## Recommended fix order

1. **G17** — return the graded lot id; without it the G2 fix is not agent-usable (small, high leverage).
2. **G9** — stop blocking under-cover planting/harvest with open-field frost logic (reproduced twice).
3. **G18 / G11 / G8** — restore sale-flow and information quality (channel-capacity hints, structured views, decision-grade scouting).
4. **G10 / G12 / G13 / G14** — fence cosmetic mechanics and hygiene.
5. **G5** — economics calibration with external data; do not fake a profitability floor.
6. **G16** — parent-agent `lat.md` updates.

After G17 and G9 land, re-run the seed-1 dispatcher probes and add a `greenhouse_specialty_year` lifecycle driver with a published NAV band before claiming agent readiness. The current reference year remains reproducibility evidence, not a profitability claim.
