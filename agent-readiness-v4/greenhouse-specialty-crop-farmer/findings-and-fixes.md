# Findings and fixes — greenhouse / protected high-value crops (v4)

Severity-ranked with exact file/symbol fixes. Every v3 finding marked `still-open`, `NEW` or `PARTIAL` was re-opened against current source. No probe was run in v4 — claims are "source-verified, runtime not re-probed". v3 IDs retained; **status is v4 status**.

Severity: **Critical** crashes a run or makes a core action unusable; **High** blocks/misleads or makes the enterprise economically unreachable; **Medium** wired-but-inert/missing decision input; **Low** calibration/hygiene/doc issue. Status: **FIXED**, **PARTIAL** (sub-item fixed, outcome short — seed 1 unprofitable), **still-open**, **NEW**, **REGRESSED** (none NEW/REGRESSED here).

---

## G9 — Medium — still-open (partial) — Harvest frost gate ignores the protected buffer

**Evidence (fixed half).** `src/farmbench/engine/water-rights.ts#frostPlantingGate:784-802` accepts `protectedBufferC` and adds it to the forecast (`:802`); `src/farmbench/tools/registry-work-order-planting.ts:794-814` passes `frostBufferC(field)`. `src/farmbench/engine/agronomy.ts#frostKillFactor` receives `protectedBufferC` (`:1016-1017`).
**Evidence (open half).** `src/farmbench/tools/registry-work-order-harvest.ts:228-234` calls `frostHarvestGate` with only `cropId`/`forecastMinC`/`override` — no `protectedBufferC`, even though `src/farmbench/engine/weather.ts#frostHarvestGate:1082-1100` accepts and applies it (`:1100`). Under-cover harvest can still be rejected by open-field frost.
**Exact fix.** In `registry-work-order-harvest.ts`, import `frostBufferC` from `protected-cultivation.ts` and pass `protectedBufferC: frostBufferC(field)` into `frostHarvestGate`; suppress `frost_gate` warnings for covered fields. Regression: harvest a protected field at −1.8 °C with a 4 °C buffer and assert no `FROST_RISK`.

## G13 — Low — still-open (partial) — Energy guard and duplicate energy line

**Evidence (fixed half).** `degreeHours` now feeds a pressure scale (`src/farmbench/engine/greenhouse-climate.ts:220`), so it is no longer dead. **Open:** `chargeGreenhouseEnergy` still guards on `state.finance.cashCents` (`:131`); protected energy is charged by `advanceGreenhouseNight` (`:169`,`:190`) while `advanceProtectedNight` also totals it (`src/farmbench/engine/protected-cultivation.ts:229`).
**Exact fix.** Guard on `next.finance.cashCents` and consolidate or document the two charge paths.

## G8 — Medium — FIXED (partial) — Scouting is paid; counts remain noise

**Fixed:** `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse:202` posts `GREENHOUSE_SCOUT_COST_CENTS` (`costCents` at `:241`). **Open by design:** counts come from `uniform(seed,'imagery',…)` (`:217`) with no hidden under-cover pressure and an undocumented 3-day cooldown (`:180-186`). **Fix:** add a seeded hidden pressure field, derive the count from it, emit a beneficial-release alert, document the cooldown.

## G14 / G16 / G18 — Low — still-open

- **G14:** `pestDegreeDayPressure`, `economicThresholdPressure`, `pestDailyGrowth` (`src/farmbench/engine/pests.ts`) have no production callers; protected validators live in `src/farmbench/engine/state/invariants-extra.ts:150,840-862` rather than `invariants-advanced-systems.ts`. **Fix:** wire or mark provisional; clarify `lat.md/invariants.md`.
- **G16:** `lat.md/crops.md#Greenhouse climate and IPM` still describes the fixed owner-only night bug; `lat.md/crop-operations.md:51` still claims `processHarvestLot` leaves a zero-quantity graded lot. **Fix:** parent-agent doc edit (out of write scope).
- **G18:** a 970 kg processed lot exceeds a 600 kg/day direct channel cap; `CAPACITY_EXCEEDED` does not name alternates. **Fix:** surface remaining capacity in `get_postharvest_status`/`get_observation` and name `sell_spot`/`settle_elevator` in the rejection.

## G17 — Medium — FIXED — Processing returns the minted graded lot id

**Evidence.** `src/farmbench/engine/postharvest.ts#processHarvestLot` returns `lotId`; `src/farmbench/tools/registry/crop-animal-expansion.ts:105-113` now includes `lotId: result.lotId` in success data (v3 omitted it). **Fix:** none; keep a process-then-sell regression.

## G12 — Low — FIXED — Transplant expiry

**Evidence.** `src/farmbench/engine/transplants.ts` now has `windowDays` (`:19-43`), `readyThroughDay` (`:61`, computed `:139-150`) and `TRANSPLANT_EXPIRED` (`:195-196`); bonus consumption/clearing is in `src/farmbench/engine/crop-completion.ts:499-503,642-644`. **Fix:** none.

## G11 / G10 — Medium — FIXED — Structured views and pest-specific beneficials

**Evidence.** `src/farmbench/engine/observe.ts:999-1007,1292-1294` publishes `protected`/`postharvest`/`transplants` views. `src/farmbench/engine/beneficials.ts#beneficialFieldFactor:129-153` takes `pestId?` and delegates to pest-specific `beneficialSuppression` (`:155-182`). **Fix:** none.

## G5 — High — FIXED — Structure affordability and benchmark profit

**Evidence.** `src/farmbench/engine/protected-cultivation.ts#protectedStructureCostCents:107-115` prices by `coveredAcres`; full cost NAV at `:209`; `FORCED_LIQUIDATION_HAIRCUTS` in `src/farmbench/engine/scoring.ts:544`. `docs/reference/scripted-year-baseline.json` seed 1/2/3 profits −478,835 / +945,707 / +1,469,650 cents (2/3 profitable, seed 1 `profitable: false`); `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 now only defines the published-flag threshold and `:40-55` fails closed when a published flag disagrees with recomputed profit in either direction; `lat.md/validity-evidence.md` and `README.md:3` record seed 1 unprofitable and seeds 2–3 profitable. Protected-pure payback not re-probed and no protected band exists — the reason G5 is PARTIAL.

## Fixed paths preserved

G1 dual clamp (`src/farmbench/engine/agronomy.ts:885`, `src/farmbench/engine/phenology.ts:448`); G2 graded lot minted by `processHarvestLot`; G3 owner-only night climate (`src/farmbench/engine/labor-system.ts#runNightDomainPasses:538`, `:555`); G4 specialist harvesters (`src/farmbench/tools/registry-work-order-activation.ts:805-818`); G6 settled direct sale (`src/farmbench/engine/market-sale-paths.ts`); G7 disease factor → `fieldPestQuality` (`agronomy.ts`); G15 prompt visibility (`src/farmbench/providers/prompt.ts#visibleToolNames`).

## v3 findings now closed or downgraded by applied fixes

- **G17** — `lotId` returned by the `process_harvest_lot` tool (`crop-animal-expansion.ts:112`).
- **G12** — transplant expiry (`transplants.ts:19,61,195-196`).
- **G11** — structured observation views (`observe.ts:999-1007,1292-1294`).
- **G10** — pest-specific beneficial factor (`beneficials.ts:129-182`).
- **G8 (fee half)** — paid scouting (`greenhouse-climate.ts:202,241`).
- **G5 (capital half only)** — covered-footprint pricing and full-cost NAV are fixed; the finding stays **PARTIAL** because seed 1 remains unprofitable and no protected-pure band exists.
- **G13 (degreeHours half)** — consumed in `greenhouse-climate.ts:220`.
- No other v3 still-open greenhouse finding was closed.

## Recommended fix order

1. G9 harvest frost gate (reproduced twice across v3/v4).
2. G18 channel capacity hints → G13 energy guard → G8 hidden pressure → G14/G16 hygiene.
3. Preserve all FIXED paths with regressions; do not reintroduce the zero-quantity lot or un-clamped yield factor.
