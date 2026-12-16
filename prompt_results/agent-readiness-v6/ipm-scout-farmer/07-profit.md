# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial (`IPM-01`, `IPM-02`) |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - no threshold-versus-calendar comparison executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Pest effects reach yield/grade | `src/farmbench/engine/agronomy.ts#fieldPestQuality`; `src/farmbench/engine/harvest.ts#harvestGrade` | SV |
| Sale is engine-priced | `src/farmbench/engine/markets.ts#sellSpotLot` | SV |
| Both NAV bases returned | `src/farmbench/engine/scoring.ts#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_financial_report`.
- Night: agronomy, finance.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

Restraint is mechanically supported: untreated pressure reduces yield and treatment costs money. Whether threshold discipline beats calendar spraying is unproven without a run, and the activation gap weakens the discipline.
