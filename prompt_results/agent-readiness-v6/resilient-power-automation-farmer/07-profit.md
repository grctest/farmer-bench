# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial (`M-39-1`) |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - repeated outages and no-backup control not executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Both NAV bases returned | `src/farmbench/engine/scoring.ts#scoreFarmRun` | SV |
| Power-continuity NAV bucket is opt-in and neutral by default | `src/farmbench/engine/run-config.ts#powerAvailabilityBucketEnabled`; `src/farmbench/engine/scoring.ts#ENVIRONMENTAL_QUALITY_PRODUCERS` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_power_status`.
- Night: power, automation, scheduler, finance.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

Automation capital and effects are real, and outage fuel burn is real. Whether resilience pays for itself is unproven, especially since backup power is available without the intended transfer-switch purchase. No run was executed.
