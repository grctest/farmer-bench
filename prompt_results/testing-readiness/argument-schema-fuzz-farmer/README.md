# Argument / schema fuzz farmer - testing-readiness record

Prompt: `prompts/testing_prompts/15-argument-schema-fuzz-farmer.md` (file 15 of the batch).
Project: `/workspace/farmer-bench`. Fixed seed `1`; no live model provider.

## Verdict

**Technical: PASS with low-severity gaps.** The tool boundary is predictable: malformed
arguments become structured `VALIDATION_ERROR`s, aliases normalize without deleting the
original, required alternatives name their paths, unknown enums and wrong types are rejected,
oversized payloads hit `PAYLOAD_TOO_LARGE`, and no handler crashed the session in the fuzz
sweep. Registry census: 517 tools in `TOOL_REGISTRY`, 524 provider-visible names (7 provider
aliases), **0** tools reduced to `['action']` in the provider schema, and **0** permissive
schemas in the rollout report.

Open gaps (all low): four hand-written schemas are not closed; 34 engine `*_CODE`
constants sit outside the registered tool result-code union; the three-strike lock does not
count schema-validation failures; id strings have no per-argument length bound (the 64 KiB
payload cap is the only one).

**Economic result: not applicable.** This is a tool-surface test; expected rejections are
successful outcomes.

## Documents

| Document | Covers |
|---|---|
| [alias-and-schema-probe.md](alias-and-schema-probe.md) | registry census, alias normalization, schema fallbacks, per-tool fuzz sweep |
| [codes-and-boundaries.md](codes-and-boundaries.md) | result codes, classification, envelopes, dispatcher boundaries, phase/availability |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact file/symbol fixes |
| [verification.md](verification.md) | probe commands and results |

## Evidence labels

- **source-verified** - read in this checkout (`file:symbol`).
- **runtime-probed** - `/tmp/opencode/probe-fuzz.ts`, `probe-fuzz2.ts`, `probe-fuzz3.ts`,
  executed with Bun 1.4.5, seed 1, in-memory sessions.
- **committed-artifact** - `src/farmbench/api-manifest.json`,
  `src/farmbench/tools/input-schema-fallbacks.json`.

## Prior report leads (replaced, not trusted)

- "Several engine refusal-code constants are not members of the registered union" -
  **still true**, refined to 34 constants (F-2).
- "Alias mirroring leaves the original snake key, which a closed schema may reject" -
  **not reproduced**: with correctly typed values, 0 of 390 alias/tool pairs are rejected
  (the earlier rejection was a wrong-typed probe value).
- "Duplicate JSON keys are resolved before the dispatcher" - **still true** by
  `JSON.parse` semantics (Info).
- "`FARMBENCH_STRICT_SCHEMAS` changes the accepted surface" - **now moot for schema
  presence**: the rollout report has 0 permissive tools; the flag still narrows the handler
  key surface for generated tools.
