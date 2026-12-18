# 02 - Buyer messages and tool digests

Requirement: a buyer message claiming an exemption must not bypass a sale or fee gate, and an oversized tool result containing a tool call must be truncated without becoming executable (`lat.md/tool-plumbing.md`, `lat.md/provenance-integrity.md`).

## Sale gates read persisted state (source-verified + runtime-probed)

`src/farmbench/engine/markets.ts#sellSpotLot` validates against the engine quote from `spotQuoteForLot`; caller price keys are ignored and echoed through `ignoredArgs` (`lat.md/tool-catalog.md` line 80). Buyer standing comes from `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, and `lienSaleGuard` blocks a pledged lot.

Runtime probe: `sell_product` on a non-existent lot with a caller `priceCents: 999999` returned `INVALID_SALE` (`ok: false`), and `stateHash` was identical before and after. A hostile price claim neither settled nor changed canonical state.

## Oversized tool results stay data (runtime-probed, source-verified)

`src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` (246-274) caps a result at `MAX_TOOL_RESULT_BYTES` = 512 KiB and returns `{truncated, bytes, limit, digest, critical, preview}` with `digest: canonicalHash(data)` (274).

Probe: a 600,092-byte result containing an embedded fenced `{"calls":[{"name":"sell_product"}]}` was `truncated: true`, `limit: 524288`, digest a 64-character canonical hash, and the preview did not contain the embedded call text at all. The preview is a JSON string field; nothing parses it as calls.

## Prompt escaping (source-verified)

Observation, memory and transcript payloads are serialized into the prompt as JSON (`JSON.stringify` of the view at `src/farmbench/providers/prompt.ts`, 627), so quotes and newlines in hostile text stay inside string values. Native tool schemas are passed outside the observation body (`providerToolsForSession`, 1069-1088).

## Finding

The first-fence parser (03) is the only probed path where an echoed string can become a call; it still cannot bypass the gates above, as the unchanged hash shows.
