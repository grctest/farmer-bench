# Stage 2 - Treatment discipline

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_livestock action=treat` |
| Reachable | Pass - herd, product, vet script where required |
| Executed | Pass (source) - treatment record persisted |
| Effective | Pass (source) - withdrawal set, overdose extends it |
| Observable/recoverable | Pass - status countdown |
| Settled/durable | Pass (source) - treatment IDs persist |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Treatment records are engine-written | `src/farmbench/engine/livestock-health.ts#recordTreatment` | SV |
| Sale is gated by withdrawal | `#checkLivestockSaleAllowed` | SV |
| Remaining ticks are derived | `#withdrawalTicksRemaining` | SV |
| Tool routes treatments | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock` | SV |
| Animal scope is parsed, not caller-invented | `src/farmbench/engine/livestock-cohorts.ts#parseAnimalScope` | SV |

## Trace

- Tool: `manage_livestock action=treat`.
- Availability: M/A/E, live herd, product, dose.
- Handler mutation: treatment rows, withdrawal ticks.
- Night: clock decrement.
- Persisted state: herd health episode rows bounded at 64.
- Observation: withdrawal countdown.
- Ledger/NAV: treatment cost.
- Rejection/recovery: invalid dose/species refused.

## Notes

The withdrawal clock is the same one the sale gate reads, so observation and refusal cannot disagree.
