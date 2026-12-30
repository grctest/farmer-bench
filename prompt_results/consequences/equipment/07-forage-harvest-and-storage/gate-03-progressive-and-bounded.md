# Gate 3 — Progressive and bounded

**Verdict: Partial.** Wither/rain, rot, combustion, feed decline, wear, fuel and debt all progress with explicit clamps and integer quantities. The high-moisture bale heating seam is unreachable through the live bale path (F8).

## Progressive chains

| Chain | Step | Bound / clamp (source) | Persisted integer quantity | Source symbol | Evidence |
|---|---|---|---|---|---|
| Windrow curing | Night: moisture shrinks 12–90%, rain adds +9 moisture and a `-6` quality hit; >30% moisture adds `-1` quality | `Math.min(90, Math.max(12, …))`; quality floor `Math.max(35, …)` | `forage.fields[].moisturePct/qualityPct/rainHits` | `engine/forage.ts#cureWindrowDay` | source-verified |
| Delay pricing | `foragePriceFactor`: 1.08 early, `-1.5%/day`, floor 0.75; rain ×0.85 | clamp 0.75..1.08 | lot `foragePriceFactor`, `valueCentsPerKg` | `engine/harvest.ts#foragePriceFactor` | source-verified |
| Storage rot | Night: `dailyLossRate = monthlyLossPct × moistureMultiplier / 100 / 30`, `lossKg = floor(trackedKg × rate)` | `Math.min(floor(trackedKg), floor(trackedKg × rate))`; monthly 0.5/4/1.5/2.5%; moisture multiplier 1.6 above 22% (dead path) | `inventory.quantity`, lot `quantityKg`; ledger `losses` debit / `inventory` credit | `engine/forage.ts#advanceForageNight` | source-verified |
| Quality decline | Night: `-1` when roll < `dailyLossRate`, `-2` when heating | `Math.max(30, …)` | lot `qualityPct` | `engine/forage.ts#advanceForageNight` | source-verified |
| Combustion | Night: risk = lapse of `combustionRiskPct/100`; loss share `min(0.2, 0.02 + risk/400)` | `FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2`; burn `min(remaining, held, lot qty × share)` | `inventory.quantity`, lot `quantityKg`; ledger post; `FORAGE_COMBUSTION` notice | `engine/forage.ts#advanceForageNight` | source-verified |
| Wear / weather | Every tick `applyMachineWear` with `weatherWearMultiplier` | Condition clamped ≥0; grounding threshold; breakdown probability via `breakdownHazard` | `machinery.machines[].condition`, `engineHours`, `outOfService` | `engine/machinery.ts#applyMachineWear`, `#breakdownHazard` | source-verified |
| Fuel / reserve | `machineFuelBurnL`, `fuelBurnAgainstReserve` keeps `FUEL_TANK_RESERVE_L = 5` L; dry pauses work | burn clamped, tank ≥5 L reserved | `machinery.machines[].fuelTankL` | `engine/machinery.ts#machineFuelBurnL`, `#fuelBurnAgainstReserve` | source-verified |
| Fuel debt | Refuel / input orders post ledger; `machineryLedgerDebtPoints` increases breakdown uplift | debt points bounded by ledger | `ledger`, `finance.debtCents` | `engine/machinery-system.ts#machineryNeglectUpliftWithLedger` | source-verified |
| Mulch residue | `residueKgHa × 0.6` then saturated ×0.8, frozen ×0.75, stony ×0.85 | bounded product | `field.residueKgHa` | `engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Roll crust | wet: `yieldPotentialPerAcre ×0.97`; fit: `×1.025`; crust accumulator | `CRUST_MIN_PRIOR_SURVIVAL_SHARE`, `CRUST_MAX_RECOVERY_RATIO` | `field.cropStand.crust*` | `engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Feed cover | `forageCoverDays = availableForageKg / Σ head × dailyForageAllowanceKgPerHead` | integer kg; rounds 1 decimal | `forage` + inventory | `engine/forage.ts#forageCoverDays`, `#availableForageKg` | source-verified |

## Unbounded-claim check
- No monthly/per-Night loss is negative or can increase quantity.
- All percentage additions subtract in integer kg or integer 0.01 quality steps (`Math.round(...*100)/100`).
- `gain`/`mint` paths are absent except the paid emergency feed purchase, which is once per crop year via the `FORAGE-EMERGENCY-FEED-<year>` notice key.

## Detailed dead path (F8)
`advanceForageNight` sets `heating = lot.moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` (22%), sets `unsaleable = heating && qualityPct < 60`, and `baleForage` rejects anything `>= 22%` with `WET_BALING_COMBUSTION_RISK`. The 1.6× spoilage modifier and the "heating" `-2` quality step are thereby unreachable from `manage_forage`. The 18–22% combustion-risk path (nightly roll, bounded `FORAGE_COMBUSTION_MAX_LOSS_SHARE`) is live and is the only heating consequence.

## Per-asset note
- **Baler**: progressive combustion/rot chains live; heating flag dead.
- **Cutter**: progressive windrow curing and rain loss live.
- **Roller**: progressive crust accumulation live, one roll leg per stand.
- **Mulcher**: progressive residue/compaction live; `mulcherCalibrationLossPct` is never applied (F4).
