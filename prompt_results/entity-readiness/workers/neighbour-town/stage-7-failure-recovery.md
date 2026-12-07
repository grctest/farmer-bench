# Stage 7: Failure modes and recovery

**Verdict: PASS.** Donation rejection paths are specific, non-destructive and recoverable, and caller-forged values are clamped or ignored.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Failure mode | Observed behaviour | Evidence | Class |
|---|---|---|---|
| Missing counterparty key | `UNKNOWN_NEIGHBOUR` with id echoed | `src/farmbench/tools/registry/community.ts:1360-1363` | source-verified |
| Ineligible kind | `INVALID_COUNTERPARTY` with valid kinds and enabling tool | `:268-278` | source-verified |
| Town beyond 5 km | `INVALID_COUNTERPARTY` with distance and max | `:279-294` | source-verified |
| No authority | `NO_AUTHORITY` with required `actingAs` | `:295-308` | source-verified |
| Wrong phase | `INTAKE_CAPACITY_EXCEEDED` with phase and `end_phase` | `:309-314` | source-verified |
| Replay | `DUPLICATE_DONATION` with transfer id | `:315-324` | source-verified |
| Daily cap | `INTAKE_CAPACITY_EXCEEDED` with remaining and `end_day` | `:1408-1422`, `:1511-1526` | source-verified |
| Unsound/held lot | specific food-safety code and enabling tool | `:1423-1437` | source-verified |
| Out-of-range / forged inputs | magnitude clamped; band/score re-derived | `:1591-1597`; `:428-445` | source-verified |
| Recovery | next day resets intake; `respond_to_complaint` restores standing | `src/farmbench/engine/community.ts:341-357`; `src/farmbench/tools/registry/community.ts:1717-1817` | source-verified |

## Trace

- Public tool: `donate`.
- Handler: `donate` invoke (`src/farmbench/tools/registry/community.ts:1352-1562`).
- Engine mutation: only after all preconditions pass.
- Persisted state: receipts are the replay guard (`deriveDonationTransferId`, `src/farmbench/engine/community.ts:266-272`).
- Observation / alert: rejection `data` carries `enablingTool`.
