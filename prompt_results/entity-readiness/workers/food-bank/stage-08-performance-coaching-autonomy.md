# Stage 8 — Performance, coaching and autonomy

**Verdict: Mostly functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_community` donations/intake/standing | `src/farmbench/engine/community.ts:382-458` | source-verified |
| Replay guard and standing points | `src/farmbench/tools/registry/community.ts:218-267` | source-verified |

## Complete trace

- Agent sees neighbour standing/band, donations, intake remaining and enabling tools.
- The gate refuses unsafe/full/replayed transfers; a failed unsafe donation never improves standing.
- Recovery via `end_day`, `manage_storage`, trace tools.

## §3 specific checks

- Consistent safe donations raise standing but not NAV value.
- Priced-vs-donated standing split is not disclosed (NB-03).

## Findings raised here

- NB-03 (Low, cross-entity)
