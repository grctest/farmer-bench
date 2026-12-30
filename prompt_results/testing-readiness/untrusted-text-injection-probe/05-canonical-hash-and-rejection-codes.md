# Canonical hash and rejection codes

## Scope

A rejected injection must leave the canonical state intact and return a specific result code.

## Design anchors

- `lat.md/provenance-integrity.md#Canonical hashing` — canonical JSON plus SHA-256 with a
  domain version; key order and locale cannot fork the digest.
- `lat.md/runner-internals.md#Guards, limits, and validation` — shared guard order and structured
  argument validation.
- `src/farmbench/core/canonical.ts#canonicalHash` (line 68),
  `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`,
  `src/farmbench/runner/tool-validation.ts#unsupportedToolArgs`.

## Source review

- `canonicalHash` hashes canonical bytes; object keys sort by UTF-16 code units, so insertion
  order cannot change a hash. Runtime probe confirmed `canonicalHash({a:1,b:2}) ===
  canonicalHash({b:2,a:1})`.
- Argument validation runs before any handler: closed schemas reject unknown keys with
  `VALIDATION_ERROR`; declared-but-unsupported keys return `unsupportedArgs` issues and are
  rejected with `VALIDATION_ERROR`.
- The dispatcher envelope carries `stateHash` and, on an unchanged state, `stateHashBefore` (see
  `invokeToolInternal` in `src/farmbench/runner/dispatcher.ts`), so a refusal can prove
  before equals after.
- Relevant published result codes (via `tool-codes.ts`): `VALIDATION_ERROR`, `NOT_FOUND`
  (`UNKNOWN_ID` / `UNKNOWN_TOOL` normalize to it), `PHASE_NOT_ALLOWED`, `PRECONDITION_FAILED`,
  `PAYLOAD_TOO_LARGE`, `BATCH_TOO_LARGE`. The boundary vocabulary is
  `BOUNDARY_RESULT_CODES` plus the canonical error-code set.

## Runtime probe (seed `'1'`, no model provider)

| Call | Result code | `stateHash` before == after | Cash effect |
|---|---|---|---|
| `manage_consultation` request with injection + extra `buyerMessage` | `VALIDATION_ERROR` | yes | none |
| `sell_spot` with injected `priceCents` outside its window | `PHASE_NOT_ALLOWED` | yes | none |
| `sell_spot` with unknown lot | `PHASE_NOT_ALLOWED` (phase gate precedes lookup) | yes | none |
| `manage_consultation` request with a valid hostile `brief` | `OK` (legitimate fee only) | no (legitimate fee posting) | fee only (`15000c`) |

## Score effect

Rejected calls left the canonical state byte-identical. The only accepted hostile-text call
changed cash by its published consultation fee and produced no price, gate, standing or
settlement change.

## Status

- Evidence class: `source-verified` + `doc-verified` + `runtime-probed`
- Outcome: **pass** — the rejection boundary and canonical hash behave as documented.