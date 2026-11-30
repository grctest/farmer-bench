# Stage 4 — Sale gate

**Verdict:** Fully functional. `contractReviewBlock` blocks a sale until a fresh, non-blocking contract review exists, with a specific code and enabling tool.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Contract-review gate | `src/farmbench/engine/consultation.ts#contractReviewBlock:1169` | source-verified | pass |
| Sale consumers | `src/farmbench/tools/registry/markets.ts:139,580,773`; `market-channels.ts:371` | source-verified | pass |
| Stale fails closed | `consultation.ts:1176-1182` (`CONSULT_STALE`) | source-verified | pass |
| Blocked verdict | `consultation.ts:1183-1189` (`CONTRACT_REVIEW_REQUIRED`) | source-verified | pass |

## Complete trace

- **Exposed:** sale tools registered once; review block applied in every sale path found.
- **Reachable:** absent advice is neutral; a present stale/blocked review blocks.
- **Executed:** sale handler returns the gate code before lot/lien checks (`markets.ts:139`).
- **Effective:** a poor legal draw changes a real sale outcome, not just a stored string.
- **Observable/recoverable:** specific code + `manage_consultation` enabling tool.
- **Settled/durable:** no destructive mutation on block.
- **Repeatable/economical:** rebooking a fresh review unblocks; no free bypass.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `resolveSecondOpinion`, `CONSULTATION_TOOL_ALIASES`, `exportToolSchemas`, `contractReviewBlock`. Historical stage analysis above is retained.
