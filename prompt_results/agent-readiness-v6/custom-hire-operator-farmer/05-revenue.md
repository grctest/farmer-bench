# Stage 5 - Revenue

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `accept_custom_job`, `record_ancillary_income` registered |
| Reachable | Pass |
| Executed | Pass (source) |
| Effective | **Partial** - caps apply, but the capped amount is returned while the *uncapped* gross drives liability bookkeeping ordering (`F26-03`) |
| Observable/recoverable | Pass - `grossCents`, `cappedCents`, `liabilityCents`, `netCents` returned |
| Settled/durable | Pass (source) - one balanced entry set |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Phase cap is applied | `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents` | SV |
| Seasonal remaining room is applied | `#seasonAncillaryRemainingCents` | SV |
| Dominance guard exists | `#ancillaryDominanceGuard` | SV |
| Capped or loss-making jobs still post and return `OK` | `lat.md/enterprise-economics.md#Ancillary income` | SV |
| Net is floored at zero | `netCents = Math.max(0, revenueCents - liabilityCents)` in `acceptCustomJob` | SV |
| Liability can exceed revenue and is charged as losses | `liabilityCents` posting in `acceptCustomJob` | SV |

## Trace

- Tools: `accept_custom_job`; `record_ancillary_income` (finance).
- Availability: as stage 3.
- Handler mutation: cash debit/custom_work credit; losses debit/cash credit.
- Scheduler/Night: none at acceptance.
- Persisted state: settled job rows, cumulative season income.
- Observation: result data echoes gross/capped/liability/net.
- Ledger/NAV: balanced entries; losses reduce NAV.
- Rejection/recovery: caps cannot be bypassed by caller.

## Notes

The arithmetic is honest about caps; the issue remains that `completed`/`daysLate` are caller inputs rather than state-derived.
