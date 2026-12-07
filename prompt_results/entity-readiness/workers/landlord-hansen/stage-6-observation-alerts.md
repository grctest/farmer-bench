# Stage 6: Observation and alerts

**Verdict: PARTIAL.** The lessor's score/band appears in the observation reputation list and lease notice/renewal alerts exist, but there is no landlord-specific view with prerequisites or a next enabling tool.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Standing disclosed | PASS | `reputation` list includes `landlord-hansen` score/band (`src/farmbench/engine/observe-views.ts:3699-3708`) |
| Tool readout | PASS | `get_reputation` returns band and record (`src/farmbench/tools/registry/community.ts:449-458`) |
| Deadlines disclosed | PASS | `lease:...:notice` and `lease:...:renewal` alerts name `give_lease_notice` / `get_lease_status` (`src/farmbench/engine/observe-alerts.ts:681-699`) |
| Landlord-specific status view | FAIL | no `landlordStandingView` analogous to `regulatorStandingView` (`src/farmbench/engine/reputation.ts:461-480`) | source-verified |
| Next enabling tool for rent negotiation | PARTIAL | `negotiate_lease` data names `decide_rent_renegotiation` (`src/farmbench/tools/registry/community.ts:1696-1703`); not surfaced in observation | source-verified |

## Trace

- Public tools: `get_reputation`, `get_lease_status`, `negotiate_lease`.
- Handler: reputation list builder (`src/farmbench/engine/observe-views.ts:3699-3708`); lease alerts (`src/farmbench/engine/observe-alerts.ts:681-699`).
- Engine mutation: none.
- Persisted state: reputation map, lease, renegotiation list.
- Observation / alert: as matrix.
- Ledger / NAV: none.

## Note

See LH-03.
