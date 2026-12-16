# 64 - The flower-holiday-demand farmer

Audit of the holiday-pulse lens: seeded seasonal price pulses, daily capacity and perishability deciding realized proceeds and unsold inventory.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention and "no runtime ledger delta measured" where a probe would appear.

## Verdict

Works: the evening close is a deterministic, mean-reverting seeded path stepped once per day by the market system; flower base prices and seasonal profiles exist and reach the quote; capacity caps a spike capture; unsold perishable flower lots expire and are written down; caller closes are ignored. One Medium gap: the "holiday" pulse is a generic Gaussian seasonal factor (max +4% pre-harvest, -10% harvest) with provisional peak days - there is no holiday-specific demand spike (e.g. Valentine's or Mother's Day), so the lens's central claim is only partially modelled.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Seeded daily path | [stage-2-seeded-daily-path.md](stage-2-seeded-daily-path.md) | works |
| 3 Holiday pulse | [stage-3-holiday-pulse.md](stage-3-holiday-pulse.md) | advisory-only (generic seasonal) |
| 4 Price profile state | [stage-4-price-profile-state.md](stage-4-price-profile-state.md) | works |
| 5 Daily capacity | [stage-5-daily-capacity.md](stage-5-daily-capacity.md) | works |
| 6 Unsold perishability | [stage-6-unsold-perishability.md](stage-6-unsold-perishability.md) | works |
| 7 Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
