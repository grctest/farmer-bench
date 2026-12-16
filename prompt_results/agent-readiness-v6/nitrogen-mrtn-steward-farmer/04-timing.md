# Stage 4 - Timing

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - timing rules enforced by the fertilizer order handler |
| Reachable | Pass |
| Executed | Pass (source) |
| Effective | Pass (source) - retention factors change credited N |
| Observable/recoverable | Pass - `FALL_N_GATED`, split-N notes |
| Settled/durable | Pass (source) - application record persists |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Fall anhydrous is blocked before day 274 or above 10 C | `src/farmbench/engine/nutrient-timing.ts#fallAnhydrousAllowed`, `#FALL_ANHYDROUS_MAX_SOIL_TEMP_C` | SV |
| Wet spring retention: 25% fall loss vs 8%, scaled by precip, +10 with inhibitor | `#wetSpringRetention` | SV |
| Nitrate credit decays with a 60-day default half-life | `#nitrateCreditDecay` | SV |
| Split-N efficacy: 0.67 single, 0.75 same stage, 1.0 distinct stages | `#splitNitrogenEfficacy` | SV |
| Unincorporated urea drops to 0.55 after 15 mm rain | `#ureaIncorporationEfficacy` | SV |
| Top-dress cutoff by stage | `#isTopDressPastCutoff` | SV |
| Retention composes fall x split x incorporation | `src/farmbench/engine/fertilizer.ts#nitrogenRetentionForApplication` | SV |

## Trace

- Tools: `fertilise_field`, `order_input`.
- Availability: M/A/E; product in stock; field.
- Handler mutation: soil nutrient pools and application record.
- Scheduler/Night: completion and nitrate credit settlement.
- Persisted state: application record with stage; product expiry day.
- Observation: staging notes.
- Ledger/NAV: expense once.
- Rejection/recovery: rejected order mutates nothing; queued order revalidates.

## Notes

Split-N notes are advisory; the nutrient engine still decides credit.
