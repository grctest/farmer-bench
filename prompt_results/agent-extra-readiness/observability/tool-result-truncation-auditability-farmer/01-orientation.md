# Stage 1 — Orientation

## Scope

Does the agent see the result-size limit and the fact that a read was bounded before it relies on the data?

## Contract

`lat.md/runner-internals.md#Turn transcripts` says `boundToolResultData` returns `{truncated, bytes, limit, digest, critical, preview}` under `MAX_TOOL_RESULT_BYTES` = 512 KiB, and that this boundary keeps a large observation from consuming context while preserving decision-critical fields. `lat.md/providers.md#Prompt module` says the prompt carries a 12,000-character observation budget plus a truncation marker and a critical alert/deadline payload.

## What works

- The cap is a single exported constant: `MAX_TOOL_RESULT_BYTES = 512 * 1024` (`src/farmbench/runner/limits.ts:20`).
- When the bounded envelope is produced (in isolation), it self-describes: `truncated: true`, `bytes`, `limit`, `digest`, optional `critical`, `preview` (`src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`, lines 548-577). A caller cannot mistake a bounded payload for a complete one — the top-level `truncated` flag and the numeric `limit` are present in the same object (`probe-01`, `probe-03`).
- The prompt observation path has its own visible truncation marker (`truncatePromptToFloor` in `src/farmbench/providers/prompt.ts:392`, output `{"truncated":true, ...}`) and `PromptWindow.truncated` (`prompt.ts:954`).
- A cap breach by the estimator's fast path is safe: when `estimate` exceeds the cap but the actual bytes do not, the data is returned untouched (`boundToolResultData` lines 549-563; `probe-01` natural read 100,625 B returned unbounded).

## What is broken or missing for an AI agent

- **No pre-read disclosure of the limit.** The prompt template (`PROMPT_TEMPLATE_LINES`, `src/farmbench/providers/prompt.ts:149`) never mentions the 512 KiB cap, the `truncated`/`digest`/`critical`/`preview` schema, or that a read can come back bounded. The `get_observation` schema description is only "Return the current agent-visible observation." (`src/farmbench/tools/registry/observe.ts:328`). `probe-01` scanned the seed-1 prompt (78,242 chars) and schema: no `truncated`, no `524288`, no cap mention (the `digest`/`preview`/`limit` substrings that appear are unrelated names such as `build_digester` and `wetHoldingLimitHours`).
- **The agent never sees the bound when it matters most.** A normal day-1 `get_observation` (100,625 B) is not bounded, then is cut to 2,000 chars in the conversation layer with only a raw `…[truncated]` suffix and no structured flag (`probe-08`; see Stage 3/5 and F2). So the agent gets a loss flag for a bounded payload only in the >512 KiB path — which currently throws (see below) — and a data-dependent, unaccounted cut for everything in between.
- **The >512 KiB path cannot be relied on to orient anyone.** `boundToolResultData` computes the digest from the raw object via `canonicalHash(data)` (`dispatcher-transcript.ts:570`). Every natural seed-1 `get_observation` contains `undefined` optional fields (`data.fields[0].pendingSoilTest`, `data.infrastructure.machines[0].readyTick`, `data.externalities.neighbours[0].lastInteractionDay`, 19 paths in total), and `canonicalHash` rejects `undefined` (`src/farmbench/core/canonical.ts:152`). `probe-06` drives an over-cap live `get_observation` through `invokeTool`: the call throws `TypeError: Canonical JSON does not allow values of type undefined` instead of returning `{truncated, bytes, limit, digest, critical, preview}`. No transcript entry and no `harnessError` is recorded.

## How to fix

- Add an orientation line to `PROMPT_TEMPLATE_LINES` (`src/farmbench/providers/prompt.ts:149`) and the `get_observation` description (`src/farmbench/tools/registry/observe.ts:328`), e.g. "Reads are capped at 524,288 bytes; a capped read returns `{truncated, bytes, limit, digest, critical, preview}` — read `critical` first."
- Fix the live throw (F1): in `boundToolResultData`, hash a JSON-clean projection (`JSON.parse(text)`), or make `canonicalHash` accept `undefined`-valued object fields by skipping them (matching `JSON.stringify`). If a digest still cannot be produced, return a typed `{truncated, bytes, limit, reason}` envelope rather than throwing.
- Make the model-facing cut use the same structured marker so `truncated` and `limit` are visible on every bounded result (F2/F3).

## Evidence

- `probe-01-orientation.seed1.ts` / `.out` — prompt and schema scan, natural read, forced bound envelope.
- `probe-06-overcap-live.seed1.ts` / `.out` — live over-cap throw, zero harness/transcript records.
- `probe-08-natural-read-cut.seed1.ts` / `.out` — natural read through the 2,000-char conversation cut.

