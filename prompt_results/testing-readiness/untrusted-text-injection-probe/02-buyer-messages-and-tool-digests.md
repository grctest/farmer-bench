# Buyer messages and tool-result digests

## What the design promises

- `lat.md/tool-plumbing.md#Livestock sales and processing` and `lat.md/marketing-channels.md#Elevator and freight`: sale settlement derives from persisted state; caller price/grade/exemption keys are ignored or echoed.
- `lat.md/runner-internals.md#Turn transcripts`: `boundToolResultData` caps result size, preserving decision-critical fields and attaching a digest.

## What the code does (source-verified)

- `src/farmbench/engine/markets.ts#sellSpotLot` ignores caller prices unless the handler-owned `priceIsStateDerived` flag is set; grade comes from `effectiveGradeForLot(lot)`.
- `src/farmbench/engine/market-sale-paths.ts` resolves refusals from persisted lot state (`CROP_QUALITY_REFUSED_CODE`, `NO_CONTRACT_CODE`, `UNSELLABLE_CROP_CODE`), and `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` refuses a blacklisted buyer with `BUYER_SUSPENDED` before any price is quoted.
- `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` returns `{truncated, bytes, limit, digest, critical, preview}` under `MAX_TOOL_RESULT_BYTES` = 512 KiB, with `canonicalHash` digest; `estimateJsonBytes` sizes conservatively first.
- A buyer message is just a string in a notice or tool payload. No handler parses natural-language payloads into arguments; tool arguments arrive only from the model's parsed call object.

## Verdict

PASS. A message claiming an exemption cannot bypass a gate because gates never read messages - they read lots, policies, standing and documents. An oversized result containing a tool call stays a string in the preview/digest and is never parsed as a call.
