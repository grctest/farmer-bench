# Prompt assembly and trimming

## What the design promises

- `lat.md/runner-internals.md#Guards, limits, and validation` and `lat.md/providers.md#Agent observability`: only fenced or native calls become actions; untrusted prose stays data; truncation keeps critical alerts and their enabling tools.
- `lat.md/provenance-integrity.md#Canonical hashing`: untrusted strings enter the canonical hash as data.

## What the code does (source-verified)

- `src/farmbench/providers/prompt.ts#buildDayPrompt` embeds memory and the observation as `JSON.stringify` values (`Memory: ...`, `Observation: ${body}`), so newlines and control characters in untrusted text stay escaped inside one JSON value and cannot forge a new protocol line.
- `src/farmbench/providers/prompt.ts#parseToolCallsFromText` (1061-1067) takes `text.match(/```(?:json)?\s*([\s\S]*?)```/)` - the **first** fenced block - and falls back to parsing the whole reply. `#parseToolCallCandidate` accepts a `{calls:[...]}` object or a bare object with `name`/`args`.
- `src/farmbench/providers/session.ts` (1081) is the only live caller, so a reply that quotes an injected fenced block before its real block executes the quoted one.
- `#parseAllToolCallBlocks` (1042-1058) already exists and merges all fenced blocks, but has no production caller.

## Risk and verdict

The parser has no notion of provenance: it cannot tell a block the model authored from one it copied out of a document, rumour or tool preview. Dispatcher validation (known tool, phase, schema, ignored-arg policy) and settlement gates still bound the damage, but a well-formed injected call can execute a legal-but-unintended action. Mitigations: prefer the last block or a dedicated sentinel/tag, reject blocks whose text appears verbatim in an observation, or use `parseAllToolCallBlocks` with an explicit policy. Trimming cannot hide the guard: tool schemas are delivered natively outside the observation body, and the floor keeps critical alerts and enabling tools.
