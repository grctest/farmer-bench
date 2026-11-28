# Stage 2 — Discovery and interaction

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_community` / `get_reputation` discovery | `src/farmbench/tools/registry/community.ts:289-368` | source-verified |
| `donate` accepts town | `src/farmbench/tools/registry/community.ts:173-183,1195-1201` | source-verified |
| `trade_with_neighbour` interaction | `src/farmbench/tools/registry/community.ts:720-756` | source-verified |
| No town-id setback gate | `TO-01` (`community.ts:554-562`) | source-verified |

## Complete trace

- Agent discovers town and can donate (kind-eligible); generic trade also works without a gate (NB-01).
- Spraying near town uses generic drift weighting; no town-specific interaction resolves the 2.5 km distance (TO-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Discovery — yes. Documented interaction via public tool — yes (donation). Distance-specific interaction — TO-01.

## Findings raised here

- NB-01 (Medium), TO-01 (Medium).
