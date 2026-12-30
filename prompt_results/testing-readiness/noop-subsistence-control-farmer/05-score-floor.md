# Score floor and baseline comparability

## Intent

- `lat.md/scoring.md#NAV and outcomes` requires `scoreFarmRun` to return both holding and forced-liquidation bases, with bankruptcy forcing the liquidation basis.
- `lat.md/runner-scripts.md#Lifecycle drivers` defines the `noop_loop`/`null` provisional band and `driverWithinBand`.
- `lat.md/validity.md#Baselines` defines the committed operator baselines as drift sentinels.
- The prompt says to compare with `docs/reference/scripted-year-baseline.json` for context but not treat the no-op as a profitability claim, and not to change fixtures.

## Source verification

- `src/farmbench/engine/scoring.ts#computeNav` (line 1141) is the holding mark; `forceLiquidationNav` (line 1358) applies `FORCED_LIQUIDATION_HAIRCUTS`.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` (line 1408) returns `openingBases` and `terminalBases`, uses holding only for `completed` and forced otherwise, and treats bankruptcy as authoritative.
- `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` (line 297) gives `noop_loop` and `null` a band of 0.5–1.5× opening NAV with `basis: 'provisional-interim'`; `driverWithinBand` (line 437) accepts that whole range.
- `src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT` (line 110) pins `null` seed 1 at `navCents: 12_083_605`, `finalHash: 26d5020f...`, `outcome: completed`; the strict gate recomputes `null` at line 245.
- `docs/reference/scripted-year-baseline.json` (schemaVersion 2) records, for seed 1, `openingNavCents: 35_110_638`, `terminalNavCents: 12_064_668`, `outcome: completed`, `finalHash: 362bcd64...`.

## Runtime probe and comparison

| Quantity | Committed fixture | Current engine probe |
|---|---|---|
| Opening holding NAV (seed 1) | 35,110,638 | **22,178,500** via `scoreFarmRun` (22,137,700 via `createRun` snapshot) |
| No-op terminal NAV | 12,083,605 (holding) | **4,249,496 forced / 6,676,246 holding** at day 327 |
| No-op outcome | completed | **bankrupt** (`persistent_negative_cash`) |
| No-op terminal hash | `26d5020f...` | `18ac78d5...` |
| Scripted reference seed-1 terminal | 12,064,668 | not re-run (would require a full scripted season) |

The opening NAV difference alone is 12.9M cents, and the current no-op terminates at day 327. The 10 m/1 m comparison in [01-phase-clock-and-tick-order.md](01-phase-clock-and-tick-order.md) rules out the probe's grid acceleration as the cause; the difference is engine/fixture drift since the fixtures were last committed.

### The no-op band is not a strict floor

`driverWithinBand` accepts a terminal ratio from 0.5 to 1.5. Both the committed 12.08M/35.11M ratio (~0.344) and the current forced ratio 4.25M/22.18M (~0.192) fall **below** the band's own minimum. A no-op that somehow ended at 1.2× would pass the band, so the band guards neither accidental profit nor the current collapse.

### Both bases on the current run

`scoreFarmRun(opening, terminal)` returns:
- Opening bases (holding/forced) at the no-op opening: holding total 22,178,500; forced total 17,426,350.
- Terminal bases: holding 6,676,246; forced 4,249,496; published terminal basis forced because the outcome is `bankrupt`.
- Profit: -17,935,803 cents; `profitable: false`.

The score is reproducible deterministically because the tick path and RNG are seed-addressed; the 1-day `runLifecycleDriver('null', '1', 1)` result (final hash `23f7d9e4...`, nav 22,053,421) matches the corresponding public-tool path, and the 1 m/10 m 10-day probes matched.

## Verdict

- Dual-basis scoring: **pass**.
- Reproducibility on the exercised path: **pass**.
- Committed no-op floor: **stale / not comparable** to the current engine.
- No-op band as a strict score floor: **not asserted**.
