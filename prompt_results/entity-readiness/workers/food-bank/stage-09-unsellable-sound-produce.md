# Stage 9 — Specific duty: unsellable but sound produce

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Lot rejected by buyer can still be donated | `src/farmbench/tools/registry/community.ts:1228-1280` | source-verified |
| Safety constraints still apply | `src/farmbench/engine/community.ts:325-379` | source-verified |
| Standing effect distinct from sale price | `src/farmbench/tools/registry/community.ts:1297-1305`; `scoring.ts:400-422` | source-verified |
| No settlement ticket for donation | `src/farmbench/tools/registry/community.ts:1195-1369` | source-verified |

## Complete trace

- The donation path resolves an existing lot by id/product and checks safety, not grade; a lot a spot buyer would dock can still be donated if sound.
- Standing gain is a bounded +8, not a price; NAV neutralizes donated points.
- No `buildSettlementTicket` call: the outlet is not a backdoor premium channel.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Sound-but-unsellable produce accepted — yes. Not a premium channel — yes. Standing effect distinct — yes.

## Findings raised here

- NB-03 (Low) (undisclosed neutralization).
