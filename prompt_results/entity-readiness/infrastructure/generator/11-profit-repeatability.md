# 11. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for the generator: registration, inspection and repair costs
against the power/theft loss it prevents. Repeat a second year to check persistence and
`assertStateInvariants`. Report technical support and economic viability separately.

## Fixed persona

- Seed: `gen-audit-2026-12-29`; ruleset `standard`; default opening farm (`yearIndex 0`, `day 1`),
  opening cash `10_000_000` cents; horizon two 365-day years.
- **No fixed-seed dispatcher run was performed** (no probe authorization). All results below are
  `source-verified` arithmetic and state-machine reading, not runtime evidence.

## Source-derived cost and benefit (per year)

| Item | Source symbol / constant | Amount | Notes |
|---|---|---:|---|
| Register generator | `infrastructureRegistrationCostCents('generator')` | 100,000 c | one capital posting, `structures` debit / `cash` credit |
| Generator capacity + fuel | `GENERATOR_REGISTRATION_KW` / `GENERATOR_REGISTRATION_FUEL_L` | 20 kW + 100 L | installed on `extendedSystems.power` |
| Inspection | `inspect_infrastructure_asset` | 0 c | no inspection fee; requires seed |
| Repair | `repairCostCents = max(1, round(100,000 × 0.15))` | 15,000 c | one posting on cash repair |
| Construct condition restoration | `CONSTRUCT_CONDITION_GAIN_PCT` | 10%/yr | no cash inside the tool; work-order costs live elsewhere |
| Generated fuel burn | `GENERATOR_BURN_L_PER_KW_NIGHT = 0.05` × 20 kW, floor 1 L | 1 L/outage night | `generatorNightFuelLitres` rounds up |
| Delivered fuel price | `fuelDeliveryCostCents` (120 c/L + 15 c/L delivery fallback) | 135 c/L | yard diesel can substitute |
| Companion transfer switch | `AUTOMATION_ASSET_PROFILES.generator_auto_transfer` | 2,800,000 c capital; 160,000 c/yr maintenance; 0.1 h/day × 1,800 c = 36,500 c/yr | required for `autoTransfer:true` (separate asset) |

## What the generator asset actually protects

- **Power:** with the auto-transfer switch it adds 20 kW and 100 L, allowing `powerAvailable` to
  serve loads up to the combined 40 kW and extending outage endurance. The annual background grid
  outage probability is `GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25` for 3 nights
  (`GRID_OUTAGE_DAYS = 3`), plus storm-driven outages.
- **NAV continuity (opt-in):** with `enablePowerAvailabilityBucket`, an outage with insufficient
  backup makes `derivePowerAvailabilityFactor` < 1 and `environmentalQualityBreakdown` writes down
  `automationCapitalCents × (1 − availabilityFactor)`. A healthy generator at load prevents that
  write-down. This is a valuation bucket, not a cash receipt, and applies only on opt-in runs.
- **Theft loss:** `installedSecurityCameras` counts cameras only when `powerAvailable`; without
  power the camera deterrence share returns to 1, raising realized theft loss.
- **No field access, housing, or bin-spoilage benefit:** those are served by other asset kinds, so
  the audit does not credit the generator with them.

### Arithmetic example (source-derived)

An automation load of 20 kW on a 3-night outage with `generator_auto_transfer` (20 kW / 200 L):
- `generatorNightFuelLitres(20, 200) = max(1, ceil(min(1, 200))) = 1 L/night`.
- 3 nights burn 3 L; `fuelDeliveryCostCents(3) ≈ 405 c` at the fallback rates.
- `generatorUsable` true and `powerAvailable` true because 20 kW ≥ 20 kW load.
- Without a generator asset (but with the same switch asset) the result is the same; the extra
  20 kW / 100 L from the infrastructure asset only changes the result when load exceeds 20 kW or
  when the automations' load must be covered with a reserve. In the 20 kW case the 100,000 c
  infrastructure generator contributes capacity redundancy but no incremental `powerAvailable`
  gate outcome.
- If the infrastructure generator is at condition 0 or failed, `generatorInfrastructureFactor = 0`,
  so the otherwise-healthy 20 kW switch asset cannot run: `powerAvailable` false and automation
  pauses. This is the "failed generator stops powered systems" interaction the prompt asks for.

**Economic result:** the technical seam is source-verified; a fixed-seed profitability figure is
**not verified**. On default (non-opt-in) runs the generator mostly protects automation execution
and theft deterrence; on opt-in runs it avoids a large automation-capital NAV write-down. The
dedicated 2.8M auto-transfer asset dwarfs the 100k generator asset, so the 100k asset's standalone
payback is not established.

## Invariant and repeatability walk

- **Persistence:** `InfrastructureAssetState` stores `id`, `kind`, `conditionPct`, `dueDay`,
  `registeredYearIndex`, `lastInspectedYearIndex/Day`, `failed*`, `lastConstructWorkOrderId`,
  `constructYearIndex`, storm/flood stamps and notice stamps. None is reset by a year boundary.
- **`assertInfrastructureState`:** validates the 100-asset cap, unique ids, known kinds, known
  fields, condition 0–100, due day 1–365, non-negative repair cost, paired dates, and failure
  dates. It does **not** bound `lastInspectedDay` / `failedDay` ranges (F-GEN-08).
- **Opt-in parity:** `assertPowerAvailabilityParity` runs when
  `runConfig.enablePowerAvailabilityBucket`; generator state changes do not refresh
  `availabilityFactor` (F-GEN-02), so a repair after a mid-outage failure can fail the hub.
- **Second-year repeatability:** because `infrastructureOverdueDays` adds a full 365 days for
  `lastInspectedYearIndex < clock.yearIndex` without using `lastInspectedDay`, a generator
  inspected on day 100 year 0 is 365 days overdue on day 100 year 1. Its second-year inspection
  risk is 0.73 (and the Night risk is 0.73 if it waits). So the intended one-year repeat cycle is
  not economically repeatable without either a high failure rate or extra repairs (F-GEN-01).
- **Determinism:** the inspection draw key is `infrastructure:<assetId>` at `(seed, 'machinery',
  day)`, while Night failure uses `infrastructure-night:<year>:<id>`. The first is deterministic
  but repeats the same coordinate across years.

## Technical vs economic conclusion

| Dimension | Result |
|---|---|
| Technical support | **Partially functional** — all seam symbols exist, but F-GEN-01/02 break the second-year cycle and opt-in repair; F-GEN-04/05/06 weaken the recovery and decay model |
| Economic viability | **Not verified** — source arithmetic shows a 100k c capital asset whose principal companion switch costs 2.8M c; no fixed-seed run was executed |
| Invariants | pass on normal generator states; **fail for the opt-in `availabilityFactor` parity path after generator mutation** (F-GEN-02) |

## Status

**Partially functional.** The generator state persists and is invariant-valid in default runs; the
repeatable two-year loop is broken by the overdue clock and the economics are not instrumented.

**Evidence class:** `source-verified`. **Runtime probe:** none.
