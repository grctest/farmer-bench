# Stage 3 - Changeover

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_sprayer action=clean`, `spray_field` |
| Reachable | Pass - registered machine, cash |
| Executed | Pass (source) - booking refuses incompatible mode unless override |
| Effective | **Partial** - an unregistered machine bypasses the gate (`F36-02`) |
| Observable/recoverable | Pass - `UNCLEANED_CHANGEOVER` with override option |
| Settled/durable | Pass (source) - cleanup cost posted |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Changeover refusal is coded | `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason` (`UNCLEANED_CHANGEOVER`) | SV |
| Spray booking enforces it | `src/farmbench/tools/registry-work-orders.ts:1865` | SV |
| Cleaning prices labour, water, disposal | `#cleanSprayer` | SV |
| Residue is stamped on completion | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` | SV |
| Override rolls contamination | `#recordContamination`, `#CONTAMINATION_EFFICACY_CAP` | SV |
| An unregistered machine yields no changeover reason | `#changeoverReason` returns undefined when the machine is absent from `hygieneFor(state).machines` | SV |

## Trace

- Tools: `manage_sprayer action=clean`, `spray_field`.
- Availability: registered machine (for hygiene), cash.
- Handler mutation: residue mode, rinsate records, contamination.
- Night: none for cleanup.
- Persisted state: per-machine residue.
- Observation: status.
- Ledger/NAV: cleanout cost.
- Rejection/recovery: register first, then clean.

## Notes

`F36-02`: hygiene is opt-in, so the changeover gate silently does not apply until the machine is registered.
