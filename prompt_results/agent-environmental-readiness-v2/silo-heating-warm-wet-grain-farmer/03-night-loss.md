# Stage 3 — Night loss (bushel debit, once per affected night)

## Scope

Does the Night pass debit real bushels through `siloHeatingLossBu` once per affected night,
with a matching ledger posting and notice, rather than only emitting a risk alert?

## What the docs promise

- `lat.md/crops.md#Yield and harvest` and `lat.md/crop-operations.md#Valuation and moisture`
  describe storage decay/shrink and the shared `siloHeatingLossBu` helper; the Night pass is
  the settlement owner.
- `lat.md/environmental-systems.md#Environmental readiness integration` says calibrated
  environmental effects settle in a standard 365-day run and are perceived through notices
  and observations.

## What the code does

- `src/farmbench/engine/market-system.ts` (Night block, lines ~590–800) computes
  `const heating = wetBin && typeof lot.moisturePct === 'number' && siloHeatingRisk(...)`
  per lot, then
  `const heatingLossBu = heating ? siloHeatingLossBu(lot.quantity, 1, SILO_HEATING_LOSS_RATE_PER_DAY, prepMultiplier) : 0`
  and subtracts it from `lot.quantity` alongside the ordinary night shrink.
- `siloHeatingLossBu` (`storage-logistics.ts:1296`) delegates to `grainQualityDecayBu`, i.e.
  `round(quantity × (1 − (1 − ratePerDay)^days) × prepMultiplier)`, with
  `SILO_HEATING_LOSS_RATE_PER_DAY = 0.002` (line 1293) and the same bin-prep multiplier
  applied to spoilage (`BIN_PREP_MULTIPLIER_PREPPED = 0.6`, `.BAITED = 0.45`, `.UNPREPPED = 1`).
- The same `heating` boolean drives both the bushel debit and the `SILO_HEATING` notice
  (with `realizedLossCents` and `enablingTool: 'manage_storage'`) and the
  `Market realized loss:heating` ledger posting via `postMarketRealizedLoss`
  (`market-system.ts:163`), so the notice and the loss cannot disagree.
- The lot's persisted `storageLossPct` and the grade aging path include the heating bushels
  in the shrink share.
- `wetBin` is `lot.wetHoldingLimitHours !== undefined`, so a lot without a live wet clock is
  not charged the heating loss even if its moisture and hours look high.
- `src/farmbench/engine/observe-alerts.ts` maps `SILO_HEATING` to `manage_storage` and puts
  it in the high-severity notice set.

## Runtime probe (fixed seed 1)

`probes/probe-night-loss.seed1.ts` → `.out` ran two consecutive Night ticks with five lots
(all 1,000 bu, in the same probe bin):

| Lot | Setup | Night 1 qty | Night 2 qty | Heating notice |
|---|---|---|---|---|
| `LOT-GRAIN-WET` | 22%, 25 C, 30 h | 968 (−32) | 937 (−31) | yes (2 bu, 1,000c) |
| `LOT-GRAIN-COLD` | 22%, 15 C, 30 h | 970 (−30) | 941 (−29) | no |
| `LOT-GRAIN-UNMEASURED` | 22%, no temperature, 30 h | 968 (−32) | 937 (−31) | yes (2 bu, 1,000c via 25 C fallback) |
| `LOT-OILSEED` | 18%, 18 C, 18 h, oilseed | 968 (−32) | 937 (−31) | yes (2 bu, 1,000c via oilseed gate) |
| `LOT-DRY` | 14%, 20 C | 999 (−1) | 998 (−1) | no |

- `expectedOneNightHeatingBuFor1000` = `siloHeatingLossBu(1000, 1, 0.002)` = `2`; the warm
  lots lose exactly 2 bu more than the cold lot (32 vs 30) and the notice text says
  "Night shrink prices 2 bu (1000c realized loss)".
- Night 1 posts one balanced `Market realized loss:heating: 0-1` entry: debit `losses`
  3,000c, credit `inventory` 3,000c (3 affected lots × 1,000c). Night 2 posts a second entry
  `Market realized loss:heating: 0-2` for another 3,000c — once per affected night, not
  compounded in a tick.
- Notices are unique per year/day/lot (`NOTICE-SILO-HEATING-<year>-<day>-<lotId>`), and the
  notice count matches the set of affected lots each night.

## Findings

- The Night loss path is real: bushels are removed, the ledger is balanced, the notice
  carries the realized loss and the enabling tool, and repeated nights each debit once.
- Two caveats feed this stage:
  - the 25 C fallback makes an unmeasured cold lot pay the heating loss (F-03);
  - the notice fires even when the lot is nearly exhausted and `heatingLossBu` rounds to 0
    (365 notices vs 42 ledger postings in the 365-day probe, F-06).
  - the co-storage contagion pass uses a hard-coded 25 C instead of the lot reading and can
    write an invalid neighbour wet clock (F-02).

## Outcome

**Works** — the Night pass debits bushels once per affected night through
`siloHeatingLossBu`; it is not notice-only.

## Evidence

- Evidence class: `source-verified` + `runtime-probed`
- Probe: `probes/probe-night-loss.seed1.ts` / `.out`
- Outcome: **pass** (with F-03/F-02 caveats)
