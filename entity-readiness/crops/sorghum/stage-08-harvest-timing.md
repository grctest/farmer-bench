# Stage 8 — Harvest timing (`sorghum`)

Gate result: **Partially functional**. Field-moisture estimation, drydown, shatter/lodging and moisture-coupled loss are live and use sorghum's own grain-handling profile, but the grade gate applied at harvest is a generic 15.5% constant that misgrades normal sorghum moisture.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Class | Gates |
|---|---|---|---|
| `estimateFieldHarvestMoisturePct` from maturity moisture/drydown/rewet/weather | `src/farmbench/engine/harvest-moisture.ts:30-54`; caller resolves profile `crop-completion.ts:821-837` | source-verified | Effective |
| Sorghum profile: typical harvest 20–26%, ideal 13–14%, drying gate 14%, severe 18%, safe storage 13–13.5%, 56 lb/bu | `src/farmbench/catalog/data/grain-handling.json:116-135` | source-verified | Effective |
| `moistureCoupledHarvestLossPct` with `safeMoisturePct` from profile max (13.5 for sorghum) | `harvest-moisture.ts:342`; `crop-completion.ts:844-852` | source-verified | Effective |
| `drydownMoisture`, `moistureDiscountCents` live | `src/farmbench/engine/harvest.ts:91-112,136-161`; preview `:528-543` | source-verified | Effective |
| `shatterLossFactor` (generic) and `lodgingLossFactor` consumed at settlement | `timing-curves.ts:497-519`; `crop-completion.ts:853-872` | source-verified | Effective |
| `harvestGrade(..., 15.5, minTestWeight)` hardcoded at settlement → all normal sorghum moisture (20–26%) graded `high moisture` | `crop-completion.ts:1176-1181`; `harvest.ts:115-133` | source-verified | Effective, Observable |
| `grainGradeAfterDrying` regrades high-moisture only to US No.2 (≤15%) or US No.3 (≤18%) — never US No.1 | `src/farmbench/engine/crop-quality.ts:889-898` | source-verified | Effective |
| Seven-day harvest-moisture forecast published by `get_field_status` | `observability.ts:190` description, `:250-338` row | source-verified | Observable |

## Full trace

1. **Public tool/action + schema.** `get_field_status` publishes a seven-day predicted harvest moisture per the tool description (`observability.ts:190`); `create_harvest_work_order` carries `fieldId`, `cropId`, `headerId`, `machineId`, `operatorId`, combine settings, `daysDelayed` derived from clock.
2. **Registration/availability.** `get_field_status` and harvest work-order tools once registered; harvest is phase/`availableToolsForState` gated and capacity/header bound.
3. **Handler.** `registry-work-order-harvest.ts` / `registry-work-orders.ts` build the harvest order; completion at `crop-completion.ts:817-1185` resolves moisture, loss and grade.
4. **Engine mutation.** `estimateHarvestMoisture(stand, handlingProfile, clock, seed, microclimate)` uses sorghum's maturity 30–35%, drydown 0.4–0.6%/day, rewet 0.5/mm; `moistureCoupledHarvestLossPct` uses safe band 13.5; `shatterLossFactor` uses daysDelayed; `harvestedYield` applies the factors.
5. **Scheduler/Night caller.** Harvest work order runs via the scheduler; nightly drydown/rewet updates soil/stand weather inputs (`agronomy.ts`).
6. **Persisted state + invariants.** Lot `moisturePct`, `testWeight`, `grade`, `harvestReport`, `valueCentsPerUnit`; `assertStateInvariants` (`invariants.ts:89`); lot quantities integer-checked.
7. **Observation/alert.** Seven-day moisture forecast, `hailDamagePct`, `frostDamagePct`, `floweringHotDays`, `gddAccrued`, `crop.stage` on `get_field_status`; no explicit "drydown forecast before booking combine" gate beyond the readout.
8. **Ledger/NAV settlement.** `valueCentsPerUnit = crop.base_price.amount_cents (450) * settledValueFactor` (`crop-completion.ts:1182-1184`); grade/moisture feed the sale haircut later.
9. **Exact symbols.** `harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`, `harvest.ts#drydownMoisture`, `#moistureDiscountCents`, `#harvestGrade`, `timing-curves.ts#shatterLossFactor`, `#lodgingLossFactor`, `crop-quality.ts#grainGradeAfterDrying` — source-verified.

## Gate assessment

- **Exposed/Reachable/Executed:** pass.
- **Effective:** partial — moisture/loss physics are profile-driven, but the harvest grade uses a foreign 15.5% ceiling.
- **Observable/recoverable:** pass — forecast visible; drying path (`manage_storage dry_batch`) exists.
- **Settled/durable:** pass — lot state persisted; `assertStateInvariants` re-run at commit.
- **Repeatable/economically:** pass technically; economics not verified.

Stage verdict: **Partially functional** — timing physics live, grade band wrong for sorghum. Finding F-02.
