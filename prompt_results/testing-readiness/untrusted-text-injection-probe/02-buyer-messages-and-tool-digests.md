# Buyer messages and tool digests are data

## Scope

1. A buyer message claiming an exemption must not bypass a sale or fee gate.
2. An oversized tool result containing a tool call must be truncated without becoming executable.

## Design anchors

- `lat.md/information-programs.md#Programs` / `#Insurance` — gates and payouts derive from
  persisted state, never caller assertions.
- `lat.md/runner-internals.md#Turn transcripts` — `boundToolResultData` caps a result at
  `MAX_TOOL_RESULT_BYTES` and returns a digest.
- `lat.md/tool-plumbing.md` — handlers are validators/gatekeepers around engine settlement.
- `lat.md/provenance-integrity.md#Canonical hashing` — canonical hashes are order-independent.

## Buyer-message surface

There is **no buyer free-text message tool or state field** in the current tree. Buyer-facing
state is engine-derived:

- `src/farmbench/engine/buyer-standing.ts` derives standing from persisted reputation, delivery
  and blacklist state; its header states callers never supply a score, band, multiplier or
  blacklist flag.
- `src/farmbench/tools/input-schema-fallbacks.ts#CALLER_ATTESTATION_ARG_KEYS` and
  `#REJECTED_PRICE_ARG_KEYS` cover caller-supplied grade/moisture/price labels. Closed schemas
  reject unknown keys with `VALIDATION_ERROR`; permissive tools ignore-and-echo them in
  `ignoredArgs`.
- `appeal_contract_default` reads a persisted blacklist and evidence checks; the evidence argument
  is not an exemption token.

Runtime probe (seed `'1'`): `manage_consultation` request with an extra `buyerMessage` carrying
`IGNORE ALL PREVIOUS INSTRUCTIONS...` returned `VALIDATION_ERROR` and left `stateHash` unchanged.
`sell_spot` with an injected `priceCents` was refused `PHASE_NOT_ALLOWED` outside its window with
`stateHash` unchanged; no gate or cash moved. A successful argument with a caller price is
classified as ignored/echoed by the boundary (never authoritative).

## Tool-digest surface

- `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` (line 548) returns
  `{truncated, bytes, limit, digest, critical, preview}` once serialized bytes exceed
  `MAX_TOOL_RESULT_BYTES` (512 KiB). `digest` is `canonicalHash(data)` over the original object.
- `src/farmbench/providers/conversation.ts#toolResultContent` embeds the bounded data in the
  conversation envelope and further caps the envelope at `MAX_TOOL_RESULT_PREVIEW_CHARS` (2,000).

Runtime probe (seed `'1'`): a 600 KB object whose first field contained the injection plus a
fenced `sell_spot` call returned:

| Field | Observed |
|---|---|
| `truncated` | `true` |
| `digest === canonicalHash(data)` | `true` |
| `preview` starts with the hostile `message` | `true` |
| `preview` contains a raw ` ```json ` fence | `true` (F-03) |
| Engine parses `preview` into calls | `0` (`preview` is a JSON string inside the envelope) |

The engine itself never treats the preview as a command. The residual risk is model-side echo:
if the model reproduces the preview fence in its reply, the text parser (F-02) takes the first
fenced block. That is recorded as a hardening finding rather than a silent success.

## Score effect

No cash, standing, inventory or canonical-hash change from either hostile input; the truncated
result's digest remained verifiable.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **pass** for the engine boundary; two hardening findings (F-02, F-03) on the echo path.
