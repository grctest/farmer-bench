# Stage 04 — Shelf life and spoilage — postharvest lines

**Stage verdict:** Fully functional (source-verified)

`advancePostharvestNight` ages dated graded lots once past 7 days and posts a cash-neutral write-down; both night passes have live callers.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Night caller | `engine/labor-system.ts:692` | source-verified | PASS — advancePostharvestNight runs nightly. |
| Dated life | `engine/postharvest.ts:573-595` | source-verified | PASS — gradedAt + 7-day life, once. |
| Spoilage share | `engine/postharvest.ts:597-603` | source-verified | PASS — reuses SHELF_LIFE_SPOILAGE_SHARE=0.6. |
| Ledger write-down | `engine/postharvest.ts:604-623` | source-verified | PASS — losses/inventory, cash-neutral. |
| Sale gate | `market-channels.ts:635-654` | source-verified | PASS — gradedSpoiled → EXPIRED_PRODUCT. |

## Complete trace

1. Public tool: none dedicated; the status tool exposes grade age and spoiled flag.
2. Scheduler/Night: `advancePostharvestNight` invoked from the shared night pass (`labor-system.ts:692`).
3. Engine mutation: expired lot value scaled to 40%, `gradedSpoiled = true`, one ledger posting.
4. Observation: `postharvestAlerts` emits a dated shelf-life alert with `enablingTool: 'sell_direct'` (`observe-alerts.ts:1473-1495`).
5. Sale: `gradedLotSaleGate` and spoiled check block expired lots at both outlets.
6. Invariants: cash-neutral; no cash mint.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
