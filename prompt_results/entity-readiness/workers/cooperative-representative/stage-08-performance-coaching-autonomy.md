# Stage 8 — Performance, coaching and autonomy

**Verdict: Mostly functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Co-op observation block | `src/farmbench/engine/observe.ts:2495-2537` | source-verified |
| `get_reputation` neighbour view | `src/farmbench/tools/registry/community.ts:303-329` | source-verified |
| Standing writers | `src/farmbench/engine/coop-system.ts:261-272` | source-verified |

## Complete trace

- Agent sees equity, haircut value, calls, standing/band, cooldown, patronage rate and a next enabling tool.
- Blacklist, call default, co-op failure and departure are simulated consequences with notices and enabling tools.
- Recovery tools: `pay_coop_call`, `appeal_contract_default`, `join_coop` after cooldown.

## §3 specific checks

- Consistent delivery and paid calls move both standing stores through bounded deltas.
- A defaulted member does not silently recover; cooldown and debt marker persist.
- Premium band mismatch limits how good standing is rewarded (CR-01).

## Findings raised here

- CR-01 (Medium)
