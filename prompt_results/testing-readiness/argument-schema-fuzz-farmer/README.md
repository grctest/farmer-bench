# Argument / schema fuzz farmer - testing-readiness record

Prompt: `prompts/testing_prompts/15-argument-schema-fuzz-farmer.md` (file 15 of 15).

## Scenario

- Fixed seed: `1`; enumerate the tool registry and fuzz each tool with missing/extra/aliased/mistyped/oversized arguments.
- Evidence labels: **source-verified** (read this session), **runtime-probed** (pure core/tool modules executed through Node 26 type stripping; the Bun engine itself was not run), **historical** (`CHANGELOG.md`).

## Runtime probe (Node 26, pure modules)

Executed `tools/registry-types.ts`, `tools/tool-codes.ts`, `tools/input-schema-fallbacks.ts`:

- `normalizeToolArgKeys({field_id:'F-001', herdId:'H-1', lot_id:'L-9', quantity:5, noise_multiplier:0.4})` returned the originals **plus** `fieldId:'F-001'`, `lotId:'L-9'`, `inventoryLotId:'L-9'`, `noiseMultiplier:0.4`, `quantityKg:5`. Nothing was deleted.
- `toolStatusForCode` / `canonicalToolCode`: `OK`->ok/OK, `QUEUED`->queued, `PARTIAL_FILL`->partial, `UNKNOWN_ID`->rejected/NOT_FOUND, `HARNESS_ERROR`->error, `VALIDATION_ERROR`->rejected, `BANKRUPT`->rejected, `NOT_FOUND`->rejected.
- `isKnownToolCode`: `OK` and the legacy `UNKNOWN_ID` are known; `FLOWER_BUNCH_ONLY`, `BUNCH_ONLY`, `NON_BUSHEL_LOT`, `COOLER_FULL`, `COOLING_REQUIRED` and a nonsense code are **not**.
- `DRY_RUN_DOMAINS` = machinery, labor, markets, finance, leases, field_work, livestock, apiary, storage, operations, scheduler (11).

## Documents

| Document | Covers |
|---|---|
| [alias-and-schema-probe.md](alias-and-schema-probe.md) | alias normalization, fallback schemas, unknown/oversized/mistyped args |
| [codes-and-boundaries.md](codes-and-boundaries.md) | result-code stability, envelopes, phase/availability, enabling tools |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |

## Headline

The boundary is predictable: malformed arguments become structured `VALIDATION_ERROR`s, aliases are mirrored without deleting originals, oversized payloads return `PAYLOAD_TOO_LARGE`, and unknown or unregistered codes are converted to typed failures rather than crashes. The strongest fuzz finding is that several engine-published refusal-code constants are not members of the registered tool result-code union, so returning one as a top-level code would be reclassified as `HARNESS_ERROR`.
