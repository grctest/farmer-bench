# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial (`F41-03`) |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - no rotated/mechanical/treadmill comparison executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Seedbank penalty reaches yield | `src/farmbench/engine/agronomy.ts:1059` (`seedbankPenalty = 0.2 * ...`) | SV |
| Harvest grade reads quality | `src/farmbench/engine/harvest.ts#harvestGrade` | SV |
| Both NAV bases returned | `src/farmbench/engine/scoring.ts#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_financial_report`.
- Night: agronomy, finance.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

Weed pressure is a real yield penalty with real control costs, so the economics are live. Whether rotation and mechanical passes beat treadmill chemistry is unproven without a run.
