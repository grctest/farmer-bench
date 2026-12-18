# Findings and fixes - tool-result truncation auditability

**Verdict: NOT READY.** The 512 KiB bounding function is conservative and
attaches a canonical digest, but the agent-visible pipeline cuts every tool
result at 2,000 characters without a digest, the delta baseline is the
unbounded projection, herd care is never preserved, and the digest cannot be
verified by the agent.

Evidence: source-verified (docs and cited symbols in this checkout).
Runtime-probed: none - the runner brief forbids running tests or simulations,
and every finding cites a file/symbol pair with its live-caller chain instead
of a `--seed 1` probe.

## Summary

| Severity | Count | Findings |
|---|---|---|
| Critical | 0 | - |
| High | 2 | F1, F2 |
| Medium | 7 | F3, F3b, F4, F5, F7, F8, F9 |
| Low | 6 | F10, F11, F12, F13, F14, F15 |

---

## High

### F1 - Provider conversation re-truncates every tool result at 2,000 chars without a digest

- Evidence:
  `src/farmbench/providers/conversation.ts#toolResultContent`
  (`conversation.ts:122-145`) slices the serialized envelope at
  `MAX_TOOL_RESULT_PREVIEW_CHARS` (`src/farmbench/runner/limits.ts:23`, 2,000)
  and appends `…[truncated]`.
  `src/farmbench/providers/conversation.ts#appendBatchResults`
  (`conversation.ts:148-179`) is the only path from dispatcher results into the
  provider conversation, called by `src/farmbench/providers/session.ts#runProviderDay`
  (`session.ts:1191-1200`).
  `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` only
  engages above `MAX_TOOL_RESULT_BYTES` = 512 KiB (`dispatcher-transcript.ts:248`,
  `limits.ts:20`).
- Impact: for 2,001 B < payload < 512 KiB the model receives a mid-JSON cut with
  no `bytes`, `limit`, `digest` or `critical`. Above 512 KiB the `critical`
  block and `preview` can be cut out of the 2,000-char slice. The 512 KiB
  auditable boundary is effectively unreachable in provider runs.
- Fix: rewrite `toolResultContent` to render a structure-aware summary:
  `code`, `roundsLeft`, then for bounded data
  `truncated`, `bytes`, `limit`, `digest`, capped `critical` ids/enabling
  tools and a short `preview`; cap each section independently and never slice
  the concatenated JSON. Alternatively raise the conversation cap to
  `MAX_TOOL_RESULT_BYTES` and let `trimConversation` own the budget. Add a unit
  test at 50 KiB asserting the digest survives.

### F2 - Delta baseline records the un-truncated projection

- Evidence: `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext`
  stores `LAST_PROJECTED_OBSERVATION.set(session, projected)` (`dispatcher-transcript.ts:95-96`)
  before returning the delta (`:97`); the caller
  `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` bounds the result
  afterwards (`dispatcher.ts:1048-1054`), and the provider conversation cuts it
  again (`conversation.ts:142-144`). `src/farmbench/engine/observe.ts#observationDelta`
  (`observe.ts:4723-4813`) covers only nine families and omits `rounds`,
  `phaseLocks`, `cashFlow`, `readiness.herdCare`, `capacity`, `owner`,
  `pendingInputs`, `storage`, `opportunities`, `sales` and
  `activity.transcript`.
- Impact: after a truncated full read, `mode:'delta'` diffs against content the
  agent never saw; unchanged hidden content is never re-delivered, and changes
  to omitted sections are invisible.
- Fix: pass a `delivered` flag (or the bounded payload) into
  `observationWithSessionContext` and update the baseline only when the
  delivered view was not cut; when the previous view was truncated, return a
  full view or a `truncatedPrevious: true` marker. Extend `ObservationDelta`
  to the decision sections above, or add `notCovered: string[]`.

---

## Medium

### F3 - Critical extraction never preserves herd care

- Evidence: `decisionCriticalPreview` reads top-level
  `record['herdCare']` (`dispatcher-transcript.ts:232`), but the observation
  nests it at `readiness.herdCare` (`src/farmbench/engine/observe.ts:3336-3342`,
  populated at `:4625-4638`, `herdCare: herdCareWithDueDay(...)` at `:4633`).
  `grep herdCare src/farmbench` finds no top-level producer. The only test
  covers top-level alerts/deadlines
  (`tests/unit/engine/p0-observation-pipeline.test.ts:102-131`).
- Fix: read `record.readiness?.herdCare`; add a test built from a real
  `buildObservation` payload with a due herd-care row.

### F3b - Enabling tools are dropped past the eighth alert, and notices are never critical

- Evidence: `critical['alerts'] = wakeWorthy.slice(0, 8)`
  (`dispatcher-transcript.ts:216`); beyond that only ids survive
  (`criticalRecordIds`, `:170-179, :219`), with no `enablingTool`, `deadlineDay`
  or message. `notices` (which carry `enablingTool`,
  `NoticeObservation` at `observe.ts:2043-2056`) are never read
  (`decisionCriticalPreview`, `:185-243`). The prompt path treats this as
  unacceptable and reports `droppedCriticalEnablingTools`
  (`prompt.ts:908-916`).
- Fix: emit `{id, severity, enablingTool, deadlineDay}` stubs for overflow
  alerts; add `notices` to the critical families with the same cap.

### F4 - The digest is not verifiable by the agent and the original is not recoverable

- Evidence: `digest: canonicalHash(data)` (`dispatcher-transcript.ts:274`) over
  data the agent never holds. `recordTranscriptEntry`
  (`dispatcher-transcript.ts:101-115`) stores only
  `{tick, phase, round, toolCalls, errorCode}`; the provider transcript keeps
  call names and argument digests but no tool result data
  (`src/farmbench/providers/session.ts#TranscriptEntry`, `session.ts:89-150`),
  and retained provider turns are capped at 5,000 rows per run
  (`lat.md/architecture.md#Run persistence and archival`). `preview` is a JSON
  prefix (`dispatcher-transcript.ts:276-279`) and cannot reproduce the digest.
  No tool can page the original.
- Fix: persist the bounded payload (or digest + tool name + args + state hash)
  on the transcript entry; add a `nextRead` hint and optional per-section
  digests; document digest semantics in the tool description.

### F5 - Digest computation is unguarded against non-canonical data

- Evidence: `canonicalHash(data)` at `dispatcher-transcript.ts:274` sits
  outside the `try/catch` that guards `JSON.stringify` (`:250-259`), in
  `boundToolResultData` (`:246`), called by
  `invokeToolDispatch` (`dispatcher.ts:1047-1054`) with no local catch; provider
  runs classify the throw as a harness fault (`session.ts:1209-1226`).
  `src/farmbench/core/canonical.ts#encode` rejects `undefined` (`canonical.ts:114-118`),
  non-finite/unsafe numbers (`:103-111`), sparse arrays (`:147-149`),
  accessors/symbols (`:150-153, :186-189`), non-plain prototypes (`:180-184`)
  and cycles (`:120-122`) - all values `JSON.stringify` accepts.
- Fix: wrap the digest in `try/catch` and fall back to
  `sha256HexUtf8(text)` with `digestBasis: 'json-text'`, or normalize `data`
  through a JSON round-trip first. Evidence computation must never throw.

### F7 - Cap, digest fields and delta mode are undocumented to the agent

- Evidence: `get_observation` is registered with no `inputSchema` and a
  one-line description (`src/farmbench/tools/registry/observe.ts:313-361`);
  `observationModeFromArgs` silently defaults unknown modes to `full`
  (`dispatcher-transcript.ts:49-55`); `PROMPT_TEMPLATE_LINES`
  (`src/farmbench/providers/prompt.ts:143-156`) never mentions truncation and
  `delta` appears nowhere under `src/farmbench/providers/`.
- Fix: add a closed schema for `mode` (and the provenance flag), document the
  cap and bound fields in the description, add a protocol line (bump
  `PROMPT_TEMPLATE_VERSION`), and reject unknown modes.

### F8 - Two different fidelity transforms for the same run level

- Evidence: `get_observation` uses `applyObservability`
  (`dispatcher-transcript.ts:82-97` -> `observability.ts:185-275`); other reads
  use `applyAgentObservability`
  (`dispatcher-transcript.ts:71-80` -> `observability.ts:351-375`), and
  `playBriefing` applies the latter directly to an `Observation`
  (`src/farmbench/runner/play.ts:176-185`). At `delayed`,
  `applyObservability` drops active alerts by `expiresAtTick`
  (`observability.ts:226-230`) while `applyAgentObservability` leaves alerts
  alone (`:292-298, :440-443`). At `missing`, only the generic transform drops
  `alerts`/`deadlines` (`MISSING_RECORD_KEYS`, `:301-324`). `noisy` scalar noise
  is unreachable because no caller passes `noisyScalars: true`
  (`:371, :421-433`).
- Fix: one authoritative transform; disclose omitted ids and enabling tools;
  never drop critical alerts.

### F9 - Critical alerts hidden by observability are never disclosed to the agent

- Evidence: `unobservableCriticalAlerts` is computed at `prompt.ts:544-561`
  and stored only on `PromptWindow` (`prompt.ts:81-92, :937-939`). `PromptWindow`
  is returned to `runProviderDay` as evidence (`session.ts:783-818`) and never
  rendered into the prompt; no tool result carries it.
- Fix: render the hidden critical ids/enabling tools into the prompt or the
  bounded result with an explicit `hiddenByObservability` marker.

---

## Low

### F10 - The `critical` block is not bounded by construction

- Evidence: whole alert/deadline records, the whole `cashFlow` object and up to
  8 herd-care rows are returned in `critical`
  (`dispatcher-transcript.ts:207-242, :275`); only the preview string is capped
  at 1,200 (`:263-269`). If `critical` pushed the bounded object over 512 KiB,
  `toolResultContent` would bound the bounded object again
  (`conversation.ts:130`), nesting a digest.
- Fix: serialize and cap `critical`, falling back to id/enabling-tool stubs,
  and assert the returned object's byte length.

### F11 - Estimator edges: `toJSON` under-count and shared references counted as cycles

- Evidence: `estimateJsonBytes` sizes objects from `Object.entries`
  (`dispatcher-transcript.ts:145-150`), so a `toJSON` value such as `Date`
  counts as `{}` while `JSON.stringify` expands it; a single `WeakSet` for the
  whole traversal (`:123, :138-139`) makes a shared reference return
  `limit + 1`. No `toJSON` exists under `src/farmbench` and no `new Date(` is
  constructed under `src/farmbench/tools/`, so the first is latent; the
  second is a false positive that forces serialization.
- Fix: treat non-plain prototypes as `limit + 1`, track only active ancestors,
  and add unit cases for a DAG and a `Date`.

### F12 - The unserializable path loses every audit field and reports a meaningless size

- Evidence: `{truncated, bytes: estimate, limit, reason}` on a
  `JSON.stringify` throw (`dispatcher-transcript.ts:250-259`); for cycles/BigInt
  the estimate is exactly `limit + 1` (`:136, :138`).
- Fix: include a best-effort top-level key list, the real text length when
  available, and an error-message preview; do not report the estimate as
  `bytes`.

### F13 - Removals are invisible to the critical extractor

- Evidence: `changedRecords` reads an array or `{added, changed}` and ignores
  `removedIds` (`dispatcher-transcript.ts:161-168`).
- Fix: publish `removedCritical` ids (with the same cap) from `removedIds`.

### F14 - Conversation collapse is a lossy layer without a digest contract

- Evidence: `trimConversation` rewrites older tool messages to
  `slice(0, 240)` + `…[collapsed]` (`conversation.ts:182, :238-255`), called
  every round from `session.ts:809-813`.
- Fix: collapse to a structured summary that keeps `code`, `digest`, `limit`
  and critical ids.

### F15 - Idempotent replay can return a pre-mutation read inside one batch

- Evidence: `idempotencyKey` for a call without `callId` is
  `native:${roundsUsed}:${digest}` (`dispatcher.ts:921-940`); `invokeBatch`
  runs every call with `countRound=false` (`dispatcher.ts:1812-1822`), so
  `roundsUsed` is constant. A batch `[get_observation, plant_field,
  get_observation]` serves the third call from the first's cache entry
  (`dispatcher.ts:1039-1043, :1069`).
- Fix: include the state hash in the key for read-only tools, or skip the
  cache when the state changed since the entry was written.

---

## Verified working (not findings)

- **Conservative estimator for plain JSON** - exact string/key sizing, 24-byte
  number over-count, structural punctuation:
  `dispatcher-transcript.ts:118-159`.
- **Real-byte re-check before truncation** - the estimate alone never decides:
  `dispatcher-transcript.ts:247-261`.
- **Published cap is a named constant** - `MAX_TOOL_RESULT_BYTES = 512 * 1024`:
  `src/farmbench/runner/limits.ts:20`.
- **Digest is canonical over the full original** - `canonicalHash` is a pure,
  versioned, key-order-stable function: `src/farmbench/core/canonical.ts:68-70`.
- **Alerts and deadlines are front-loaded with dropped-id counts** -
  `decisionCriticalPreview`: `dispatcher-transcript.ts:199-228`.
- **Prompt-side floor cut preserves critical alerts, deadlines and enabling
  tools and records the drops** - `truncatePromptToFloor`,
  `prompt.ts:378-484`, window evidence `:917-950`.
- **`cachedObservation` key covers every observation option, full transcript
  content included, and the cache stores full views** -
  `src/farmbench/engine/observe.ts:786-813, :781-783`; its only caller is
  `buildDayPrompt` (`prompt.ts:523`).
- **Projection precedes bounding on the dispatcher path** -
  `dispatcher.ts:1048-1054`.
