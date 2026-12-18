# Stage 3 - Digest and preview

## Contract

A truncated result should carry `truncated`, `bytes`, `limit`, `digest`,
`critical` and `preview`, and the digest should verify against the original.

Docs:
- `lat.md/runner-internals.md#Turn transcripts` - "`boundToolResultData`
  returns `{truncated, bytes, limit, digest, critical, preview}` under
  `MAX_TOOL_RESULT_BYTES` = 512 KiB."
- `lat.md/runner-internals.md#Observation and result caching` -
  "`boundToolResultData` then attaches a `canonicalHash` digest so a truncated
  preview is still auditable against the original payload."
- `lat.md/provenance-integrity.md#Canonical hashing` - `canonicalHash` is the
  versioned, key-order-stable digest.

## What works

`src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`
(`dispatcher-transcript.ts:246-281`) is honest about the decision it makes:

- It only truncates after both the conservative estimate **and** the real
  serialized byte length exceed the limit (lines 247-261). A payload that is
  merely expensive to estimate is returned untouched (same object identity, so
  the dispatcher keeps the original envelope).
- On truncation it reports the real `bytes`, the published `limit`, and
  `digest: canonicalHash(data)` over the full original (lines 270-275).
- `preview` is a prefix of the actual JSON text, front-loaded with a
  `CRITICAL: ${JSON.stringify(critical)}` block and capped at
  `MAX_TOOL_RESULT_PREVIEW_CHARS` = 2,000 (lines 262-279,
  `limits.ts:23-26`).
- A result that cannot be serialized returns a typed reason instead of
  throwing (`dispatcher-transcript.ts:249-259`).

The `critical` extraction is covered by
`tests/unit/engine/p0-observation-pipeline.test.ts:102-131` (deadlines and a
high alert precede filler text) - read, not run. The digest itself is a pure,
recomputable function of the data (`src/farmbench/core/canonical.ts#canonicalHash`,
`canonical.ts:68-70`).

## What is broken or missing for an AI agent

### F1 (High) - The provider conversation re-truncates every tool result at 2,000 chars with no digest

Live-caller chain: `src/farmbench/providers/conversation.ts#toolResultContent`
(`conversation.ts:122-145`) is called by
`src/farmbench/providers/conversation.ts#appendBatchResults`
(`conversation.ts:148-179`, calls at 163 and 175), which is called by
`src/farmbench/providers/session.ts#runProviderDay` after
`invokeBatch` (`session.ts:1191-1200`).

- `toolResultContent` serializes `{ok, code, roundsLeft, navCents, data, ...}`
  and then returns `payload.slice(0, MAX_TOOL_RESULT_PREVIEW_CHARS)` +
  `…[truncated]` (`conversation.ts:142-144`). `MAX_TOOL_RESULT_PREVIEW_CHARS`
  is **2,000** (`runner/limits.ts:23`).
- `boundToolResultData` only engages above **512 KiB**
  (`dispatcher-transcript.ts:248`). Therefore every tool result between 2,001
  characters and 512 KiB is cut by the conversation layer with a bare marker -
  no `bytes`, no `limit`, no `digest`, no `critical`. This is the common case:
  `buildDayPrompt` budgets 12,000 characters for the observation alone
  (`prompt.ts:500`), so even a modest `get_observation` result is far above
  2,000.
- When the payload *is* above 512 KiB, the bounded object survives only
  partially: the digest ends around character 190 of the message
  (`{"ok":true,"code":"OK","roundsLeft":N,"navCents":N,"data":{"truncated":true,"bytes":N,"limit":524288,"digest":"<64 hex>"`),
  but `critical` starts around character 215 and the final `preview` field is
  last. With 1,785 characters left in the slice, a critical block with eight
  alerts plus deadlines can be cut mid-JSON and the preview is lost entirely.
  The agent receives invalid JSON with no indication of which field was cut.
- The conversation collapse adds a third cut: `trimConversation`
  (`conversation.ts:238-304`) rewrites older tool messages to
  `content.slice(0, COLLAPSED_TOOL_RESULT_CHARS)` + `…[collapsed]` with
  `COLLAPSED_TOOL_RESULT_CHARS = 240` (`conversation.ts:182, 246-255`), called
  every round from `session.ts:809-813`. No digest contract is preserved there
  either.

Net effect: the 512 KiB digest boundary is effectively unreachable in provider
runs; the agent-visible cap is 2,000 characters with a non-auditable marker,
and the one field that would make the loss auditable (`digest`) only exists for
payloads far larger than the cut.

### F4 (Medium) - The digest is not verifiable by the agent and the original is not recoverable

Evidence, source-verified:
- `digest: canonicalHash(data)` is a commitment over data the agent never
  holds. The transcript persists only `{tick, phase, round, toolCalls,
  errorCode}` - `recordTranscriptEntry` (`dispatcher-transcript.ts:101-115`)
  stores no result payload - and the provider transcript keeps only call names
  and argument digests, no tool result data (`src/farmbench/providers/session.ts#TranscriptEntry`,
  `session.ts:89-150`; `lat.md/runner-internals.md#Concurrency and commit
  helpers`).
- The `preview` is a JSON prefix: it cannot be deserialized to the original and
  therefore cannot reproduce the digest.
- No tool can page the original payload back. `get_observation` rebuilds the
  whole observation (`registry/observe.ts:338`), and the other reads are
  paginated by their own limits, not by the digest.
- Nothing in the tool description or prompt explains what `digest` is or how to
  use it (see F7 in [01-orientation.md](01-orientation.md)).

Impact: the agent can see *that* something was lost but has no way to check
*what*. "Auditable" currently means auditable by an operator who re-runs the
same seed and state, not by the agent in the loop.

### F5 (Medium) - Digest computation is unguarded against JSON-serializable but non-canonical data

Live-caller chain: `boundToolResultData` (`dispatcher-transcript.ts:246`) calls
`canonicalHash(data)` at line 274 - **outside** the `try/catch` that guards
`JSON.stringify` (lines 250-259). It is called from
`invokeToolDispatch` (`dispatcher.ts:1047-1054`), which has no `try/catch`
around it; in provider runs the throw is caught one level up in
`runProviderDay` (`session.ts:1209-1226`) and recorded as a harness fault,
which ends the batch as `harness_error`.

`canonicalHash` -> `canonicalStringify` -> `encode` throws `TypeError` for
values that `JSON.stringify` accepts: `undefined` (canonical.ts:114-118),
non-finite or unsafe-integer numbers (103-111), sparse arrays (147-149),
accessors and symbol keys (150-153, 186-189), non-plain prototypes such as
`Map`/`Set`/`Date` (180-184), and cycles (120-122). Tool result data is typed
`unknown` and nothing normalizes it between the handler and the digest, so one
such value in an oversized payload turns a bounded read into a harness error
instead of a truncated result.

### F10 (Low) - The `critical` block is not bounded by construction

`decisionCriticalPreview` keeps whole alert and deadline objects (up to 8
each), the whole `cashFlow` object, and up to 8 herd-care records
(`dispatcher-transcript.ts:207-242`), and `boundToolResultData` returns them
verbatim in `critical` (line 275). Only the *preview string* is capped at 1,200
critical characters (lines 263-269). The returned bounded object's size is
therefore not bounded by `MAX_TOOL_RESULT_BYTES` by construction; it happens to
fit for today's alert shapes. If it did not, `toolResultContent` would bound
the bounded object again (`conversation.ts:130`), producing a nested digest
whose preimage the agent also cannot see.

### F12 (Low) - The unserializable path loses all audit fields

When `JSON.stringify` throws, the result is
`{truncated, bytes: estimate, limit, reason: 'unserializable tool result'}`
(`dispatcher-transcript.ts:250-259`): no `digest`, no `critical`, no `preview`.
`bytes` is the *estimate*, and for cycles/BigInt that estimate is `limit + 1`
by construction (`dispatcher-transcript.ts:136, 138`), so the reported size is
meaningless. The agent learns nothing about what the payload contained.

## How to fix

1. **F1:** make `toolResultContent` structure-aware instead of slicing the
   concatenated JSON. If `result.data` is a bounded envelope, render it
   compactly (marker, `bytes`, `limit`, `digest`, the first N critical ids and
   a short preview) and cap each section; or raise the conversation cap to
   `MAX_TOOL_RESULT_BYTES` and let `trimConversation` do the only budget cut.
   Keep the digest as the first field after the code so a later cut always
   retains it. Add a unit test for a 50 KiB result asserting the digest is
   present in the tool message.
2. **F4:** persist the bounded payload (or at least the digest plus the tool
   name, args and state hash) on the transcript entry so an operator can verify
   it; give the agent a `nextRead` hint (tool + narrowed arguments) and, where
   cheap, per-section digests.
3. **F5:** wrap the digest in `try/catch` and fall back to
   `sha256HexUtf8(text)` (`canonical.ts:83-85`) with a
   `digestBasis: 'json-text'` field, or normalize `data` through a
   JSON round-trip before hashing. Never let evidence computation throw.
4. **F10:** serialize `critical` once, cap it, and if it exceeds the reserve
   keep ids/enabling tools only; assert the returned object's byte length
   against the limit.
5. **F12:** add a best-effort top-level key list, the real `text` length when
   available, and a `preview` of the error message; do not report the
   `limit + 1` estimate as `bytes`.
