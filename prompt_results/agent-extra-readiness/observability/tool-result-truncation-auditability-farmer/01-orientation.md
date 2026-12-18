# Stage 1 - Orientation

## Contract

The agent should be able to see the result-size limit, and to know that a read
was bounded, *before* it relies on the returned data.

Docs:
- `lat.md/runner-internals.md#Turn transcripts` - "`boundToolResultData`
  returns `{truncated, bytes, limit, digest, critical, preview}` under
  `MAX_TOOL_RESULT_BYTES` = 512 KiB. This is the boundary that keeps a large
  observation from consuming the agent's context while preserving
  decision-critical fields."
- `lat.md/providers.md#Prompt module` - the prompt module is where the bounded
  result enters the model's context.
- `lat.md/providers.md#Agent observability` - the prompt pipeline "preserves
  severity, enabling tools and critical fields under truncation".

## What works

- **The bounded envelope is self-describing when it is produced.**
  `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` returns
  `truncated: true`, the real UTF-8 `bytes`, the published `limit`, a 64-hex
  `digest`, an optional `critical` block and a `preview`
  (`dispatcher-transcript.ts:270-280`). The envelope around it keeps
  `roundsLeft`, `navCents`, `availableTools` and `stateHash`
  (`src/farmbench/runner/dispatcher.ts:707-753`).
- **The cap is a named constant, not a literal.**
  `src/farmbench/runner/limits.ts#MAX_TOOL_RESULT_BYTES` is `512 * 1024`
  (`limits.ts:20`), with named preview constants at `limits.ts:23-26`.
- **The prompt-side floor cut is explicit.** When the prompt is cut to the
  usable floor, `truncatePromptToFloor` prepends a truncation marker and keeps
  critical alerts/deadlines (`src/farmbench/providers/prompt.ts:378-484`).

## What is broken or missing for an AI agent

### F7 (Medium) - The cap, the digest fields and delta mode are undocumented to the agent

Evidence, source-verified:
- `src/farmbench/tools/registry/observe.ts#observeToolEntries` registers
  `get_observation` with the description "Return the current agent-visible
  observation." (`registry/observe.ts:316-321`). It has **no `inputSchema`**, no
  mention of `MAX_TOOL_RESULT_BYTES`, no mention of `truncated`/`digest`, and no
  mention of the `mode` argument.
- `src/farmbench/runner/dispatcher-transcript.ts#observationModeFromArgs`
  reads `mode` and silently maps anything that is not exactly `'delta'` to
  `'full'` (`dispatcher-transcript.ts:49-55`). With no schema, a typo such as
  `{mode:'diff'}` is accepted, charged a round, and returns a full view with no
  warning.
- `src/farmbench/providers/prompt.ts#PROMPT_TEMPLATE_LINES` (the fixed protocol
  the model reads every round, `prompt.ts:143-156`) contains no line about
  result truncation, digest verification or delta reads. The word `delta` does
  not occur anywhere under `src/farmbench/providers/`.
- The 512 KiB limit is only published in operator docs
  (`lat.md/runner-internals.md`, `lat.md/providers.md`), which are not part of
  the model's prompt.

Impact: the agent can only learn that a read was bounded *after* the fact by
noticing the marker, and it is never told that `mode:'delta'` exists or how to
verify the digest. It cannot orient before relying on the data, which is the
stage's contract.

### F1 (High, shared with stage 3) - Orientation is undermined by a second, smaller cut

Even a correct bounded envelope is not what the model receives. See
[03-digest-and-preview.md](03-digest-and-preview.md): `toolResultContent`
slices the serialized tool message at 2,000 characters with a bare
`…[truncated]` marker (`providers/conversation.ts:122-145`). For the common case
(2,000 B < payload < 512 KiB) the agent sees raw data cut mid-JSON and never
sees `bytes`, `limit` or `digest` at all, because `boundToolResultData` did not
engage. The agent therefore cannot even orient on the published cap from what
it receives.

## How to fix

1. Give `get_observation` a closed `inputSchema` declaring
   `mode: { enum: ['full','delta'] }` (and the provenance flag), and reject an
   unknown mode with `VALIDATION_ERROR` instead of defaulting to full
   (`registry/observe.ts:313-361`, `dispatcher-transcript.ts:49-55`).
2. Extend the tool description with the cap and the bound fields: "Results are
   capped at 512 KiB; an oversized result returns `truncated`, `bytes`,
   `limit`, `digest`, `critical` and `preview`; `mode:'delta'` returns changes
   since the previous read."
3. Add one protocol line to `PROMPT_TEMPLATE_LINES` (bump
   `PROMPT_TEMPLATE_VERSION`) telling the model to treat a `truncated` result as
   incomplete, to read `critical`, and to re-read with narrower arguments rather
   than assume the omitted tail.
4. Make the provider conversation cap disclose the same fields (F1), otherwise
   orientation is still defeated below 512 KiB.
