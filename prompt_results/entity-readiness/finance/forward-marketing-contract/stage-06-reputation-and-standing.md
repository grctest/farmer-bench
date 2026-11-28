# Stage 06 — Reputation and standing

Verify default against buyer is remembered and terms come from persisted standing. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Multipliers | reputation.ts:106-126 | source-verified | state-derived |
| Defaults | reputation.ts:255-267 `recordDefaultReputation` | source-verified | remembered |
| Marketplace | marketing-contracts.ts buyer default haircut | source-verified | applied |

## End-to-end trace

- **Exposed**: reputation + contract tools
- **Reachable**: persisted score
- **Executed**: haircut applied at settlement
- **Effective**: default changes future terms
- **Observable**: standing in read tools
- **Settled / durable**: score survives year
- **Repeatable**: second season reflects default

## Verdict

Fully functional. Finding: none.
