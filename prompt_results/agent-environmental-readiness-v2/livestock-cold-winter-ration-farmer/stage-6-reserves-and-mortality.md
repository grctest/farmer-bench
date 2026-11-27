# Stage 6 — Reserves and mortality

**Question:** do cover days and cold-driven demand raises actually consume reserves and drive losses?

## Source-verified mechanics

- `reserveCoverageDays(reserve, dailyNeed)` (`src/farmbench/engine/livestock-reserves.ts:272-284`) returns `Infinity` at zero need; clients map it to a sentinel (`UNBOUNDED_DAYS_SENTINEL` = 999 per `lat.md/nutrient-herd-detail#Reserves and mortality`).
- `reserveQualityReport` (`:295-344`) applies `waterFreezeFraction(tMinC, heatedWater)` to usable water, computes feed/water days remaining and emits alerts for low quality, frozen water and under-one-day cover.
- `dailyMortality` (`:194-269`) adds feed shortfall `(1-feed)*0.02`, water shortfall `(1-water)*0.035`, condition, health, thermal >0.5, crowding and disease causes, returning a bounded expected rate and integer head loss.
- `conditionDrift` (`:136-188`) subtracts up to 0.25 for feed shortfall and 0.35 for water shortfall, plus 0.15 × thermal stress; this feeds the next night's condition and mortality.
- The tick wires thermal mortality/penalty into these via `thermalReserveForHerd` (`livestock-tick.ts:222-253`) and `herdSufficiency`; winter top-up debits inventory (`livestock-tick.ts:1008-1018`).

## Gaps / broken

- `waterFreezeFraction` returns 0 whenever `heated === true` (`livestock-reserves.ts:100-105`), and `winterRationForHousing` assumes `heated` for all confined housing (`grazing.ts:470`), so a confined herd without a purchased trough heater can be reported as having full drinkable water. This defeats the cold-driven water-shortfall mortality path for the common confined case.
- Mortality rounding uses `floor` below a 0.5 rate (`livestock-reserves.ts:260-263`), so small chronic shortfalls on small herds can produce zero realized head loss for many nights.

**Verdict:** works — real reserve consumption and loss settlement — with the confined-heating conflation as the main defect. **Runtime-probed: none.**
