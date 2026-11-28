# Stage 8 — Performance, coaching and autonomy

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Status tools expose sessions/offers/expiry | `src/farmbench/tools/registry/advanced-systems.ts:137-162` | source-verified |
| Relationship score/factor published | `src/farmbench/tools/registry/advanced-systems-negotiation.ts:20-41` | source-verified |
| Standing persisted/mirrored on lease conduct | `src/farmbench/engine/lease-shared.ts:21-32`, `community.ts:461-484` | source-verified |
| Counterparty autonomy (accept/counter/refuse/expire) | `src/farmbench/engine/negotiation.ts:421-470` | source-verified |

## Complete trace

- Agent reads `get_negotiation_status`, `get_reputation`, `get_lease_status`; next enabling tools `make_negotiation_offer` / `decide_rent_renegotiation` are in responses (`:1507`).
- Consistent good conduct raises named-lessor score via renewal/renegotiation; negotiation opening ignores it (LD-01), so coaching feedback is split.
- Autonomy is simulated: seeded reservation price and concession schedule produce accept/counter/refuse; no rubber stamp.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Standing/rounds/expiry/next action visible — yes.
- Good dealing improves *lease* terms measurably; negotiation terms do not reflect it (LD-01).
- Neglected relationship does not silently recover — bounded persisted score, no auto-reset except expiry no-op.

## Findings raised here

- LD-01 (High), LD-04 (Medium).
