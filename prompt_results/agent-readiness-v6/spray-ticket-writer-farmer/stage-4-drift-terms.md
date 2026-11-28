# Stage 4: drift terms

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Ticket buffer is validated and persisted as effect data | `spray_field` with `bufferM` | `extractSprayTicketFields` validates type | stored on order effect | scheduler passes effect | effect data | n/a | advisory | spray-ticket-terms.ts:557+ | source-verified |
| Drift geometry uses caller-overridable distance | `spray_field` | `legal.bufferM`/`distanceToSensitiveM` from caller or state | feeds legal gate | n/a | n/a | warnings | priced at commit | work-order-planning.ts:400-411,476-481 | source-verified |
| Downwind deposition reaches neighbour complaints | `spray_field` completion | `applySprayDriftComplaints`, `driftDepositionFactor` live | complaint posting | Night inspection | complaint + standing | alerts | standing multiplier | community.ts, weather.ts | source-verified |
| Complete tickets reduce priced exposure | `spray_field` | drift multiplier via completeness | priced factor at settlement | n/a | n/a | n/a | 0.5 vs 0.75 factor | sprayTicketDriftMultiplier | source-verified |

## Complete source trace

A complete ticket lowers the priced drift multiplier through `sprayTicketCompleteness`, and drift deposition is computed from field weather and neighbour geometry via `driftDepositionFactor`, reaching complaints and standing at settlement. However, the buffer the legal gate enforces is the caller-overridable `legal.bufferM`/`distanceToSensitiveM`, so the ticket's stated buffer can disagree with the enforced geometry (T-04); the ticket buffer is advisory rather than the geometry authority.

## Stage findings

- T-04: stated buffer can differ from the state-derived legal buffer.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
