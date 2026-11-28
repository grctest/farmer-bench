# Stage 2 — Discovery and interaction

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_reputation` / `get_community` discovery | `src/farmbench/tools/registry/community.ts:289-368` | source-verified |
| Lease/renewal/renegotiation tools registered | `src/farmbench/tools/registry/leases.ts:226,1413`; `community.ts:1431` | source-verified |
| `landlordReputationKey` used by rent renegotiation | `src/farmbench/tools/registry/community.ts:1468` | source-verified |
| `open_negotiation` uses generic key | `src/farmbench/tools/registry/advanced-systems.ts:383-385` | source-verified |

## Complete trace

- Agent discovers lessor through reputation/lease tools; renewal and rent renegotiation resolve the named id.
- `open_negotiation` still reads the generic key (LH-01), so the discovered standing does not price the negotiation.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Discovery — yes. Documented interaction via public tool — yes. Standing-driven negotiation — LH-01.

## Findings raised here

- LH-01 (High).
