# 02 — Provider protocol fidelity: native calls, honest budgets, abort, telemetry

Sources: BM-4, BM-9, BM-11, BM-12 · PB-7 · CS-5 · EH-9, EH-12, EH-13.

## Goal

Every model action reaches the simulation exactly once through a faithful
channel, and every failure is classified honestly. After this task: native tool
calls execute (text parsing is the fallback, not the only path); round-budget
exhaustion is its own failure class; observation budgets report correct numbers;
cancellation actually cancels; telemetry events fire in the right order; and
model-listing failures cannot silently shrink the context window.

## Background (as-is)

**Implementation notes (Nov 2026):**
- The "duplicated tool-call parser" claim was partially wrong: `play.ts`
  (`parsePlayCalls`) and `season/cli.ts` (`parseCallsJson`) parse *human/CLI*
  JSON input (no fenced blocks, bare arrays allowed), while
  `parseToolCallsFromText` parses *model* output (fenced blocks, single-object
  fallback). Different grammars, different contracts — unifying them would be a
  bug. Only the timeout transport was unified (`providers/transport.ts`); the
  parsers stay separate and this is now documented in code. (Audit CS-5
  corrected the same way.)
- The `round_budget` tail in `runProviderDay` is unreachable on solvent farms
  (the backstop always advances) and bankrupt farms return earlier — the
  literal + mapping + union change is dead-code hardening plus taxonomy
  completeness, verified by mapping tests rather than an end-to-end run.
- `latencyMs` on failed requests now records elapsed wall time instead of 0.

- `providers/session.ts:626-641` — the day loop only parses fenced JSON text
  (`parseToolCallsFromText`), although both adapters populate
  `ProviderResponse.toolCalls` (`providers/openrouter.ts:137`,
  `providers/ollama.ts:117`) and native schemas are sent
  (`providers/session.ts:368-389`). A tool-native model with empty assistant text
  is recorded as `NO_ACTION_RESPONSE` and executes nothing.
- `providers/session.ts:737-742` + `season/orchestration.ts:106-116` — a day that
  never advances builds its failure class from an empty response
  (`classifyFailure({ responseText: '', toolCallCount: 0, ... })` →
  `no_action_response`), and `seasonFailureClass` prefers that over the
  `round_budget → interrupted` mapping. Budget exhaustion is misreported as model
  passivity.
- `providers/session.ts:217-222` — explicit `maxObservationChars` multiplies by
  `CHARS_PER_TOKEN` (4) when converting chars→tokens, reporting 16× the true
  token count; the model-context branch correctly multiplies the other way.
- `providers/session.ts:303-318,483-519` — `truncated` is always `false`;
  `maxObservationChars` only feeds an `overflow` boolean, and overflow fails the
  day as `provider_failure`. Fail-closed is fine; the field names lie.
- `providers/types.ts:9-17`, `providers/session.ts:540-558`,
  `providers/openrouter.ts:107-113,183-210`, `providers/ollama.ts:98-101,172-199`
  — `ProviderRequest` has `timeoutMs` but no `signal`; `runProviderDay` samples
  `options.signal?.aborted` only between rounds; `withTimeout` rejects the race
  while the HTTP request keeps running (tokens/cost/quota still consumed).
  Duplicated `withTimeout` implementations in both adapters (CS-5).
- `providers/session.ts:642-680` — the observer emits `completed` *before*
  `invokeBatch` runs; a batch throw (`agent_failure`) never gets a matching
  `failed` event, and tool-level failures are absent from the transcript.
- `providers/openrouter.ts:164-166`, `providers/ollama.ts:146-148`,
  `providers/session.ts:238-240`, `providers/preflight.ts:90-93` —
  `listModels()` catches everything → `[]`; discovery silently falls back to
  12,000 chars; preflight downgrades to a warning. Bad keys/outages pass
  preflight and lose the real context window.

## End state

1. `response.toolCalls` preferred when non-empty; fenced-text parsing used only
   when native calls are absent. Each transcript entry records
   `channel: 'native' | 'text'` so parity/failure analysis can separate model
   capability from protocol adherence. Text protocol stays (preservation).
2. `runProviderDay` returns `('round_budget', 'round_budget')`; season taxonomy
   gains the `round_budget` class mapped explicitly (no fallthrough to
   `no_action_response`, which is reserved for received-but-empty responses).
3. `discoverObservationChars`: explicit branch divides
   (`Math.floor(explicitMaxChars / CHARS_PER_TOKEN)`); a unit test pins both
   branches and documents the constant's direction.
4. Window honesty: either implement a bounded prompt builder that records exactly
   what was dropped, or remove the `truncated` field (keep `overflow`) and keep
   fail-closed overflow. Do not keep a field that is always false.
5. `ProviderRequest.signal?: AbortSignal`; per-request `AbortController` linked to
   the operator signal **and** the timeout; abort classifies as
   `interrupted`/`TIMEOUT`; a default timeout always applies.
6. Telemetry order: `completed` emitted after `invokeBatch` succeeds; batch throw
   emits `failed` with `failureClass: 'agent_failure'`; `requestId` includes run
   identity (coordinates with task 09's uniqueness work).
7. `listModels` returns a tri-state (`ok | unsupported | error`); preflight fails
   on `error`, warns on `unsupported`; discovery records
   `source: 'fallback:list-error'` instead of silently succeeding.

## Step plan

1. Failing tests first: native-only scripted adapter (empty text + toolCalls)
   executes and records `channel: 'native'`; `round_budget` day classifies as
   `round_budget` in provider result **and** season record; explicit-chars
   conversion test (`12_000 chars → ~3_000 tokens`); abort-mid-request test
   (adapter observes abort; outcome `interrupted`); observer-ordering test
   (no `completed`-without-outcome on batch throw).
2. Implement native-preferred parsing + channel labels. Keep the text parser as
   fallback; unify the duplicated timeout into `providers/transport.ts` at the
   same time (CS-5), preserving retryability semantics per error code.
3. Rewire failure mapping (`round_budget` class end-to-end) and fix the char
   conversion; resolve the `truncated` field one way or the other (bounded
   builder preferred, honest-fields acceptable — record the decision).
4. Add `signal` to the request contract, link controller, default timeout;
   reclassify abort outcomes; verify no double-count of usage on timeout.
5. Fix observer ordering + tri-state `listModels`; update preflight and
   discovery call sites; add a test where listing fails → preflight fails and
   the transcript records the fallback source.

## Acceptance criteria

- [ ] Native-only model response executes its calls; transcript shows
      `channel: 'native'`; text-only behavior unchanged (parity test).
- [ ] `round_budget` is a distinct class in provider results, season manifests,
      and reports (grep shows no `classifyFailure({ responseText: ''` path).
- [ ] Char/token conversion pinned both directions with a unit test.
- [ ] `truncated` either implemented (with drop-record) or removed; no
      always-false field ships.
- [ ] Abort during in-flight inference cancels the adapter request and yields
      `interrupted`; timeouts do not leave running requests.
- [ ] Observer emits exactly one terminal event per request (`completed` after
      success, `failed` on batch throw); request IDs unique per run (09 extends
      this to seasons).
- [ ] Failed model listing fails preflight (not a silent 12,000-char fallback).
- [ ] `bun run check` + `bun test` green.

## Verification

- `bun run check` + `bun test`.
- Targeted: `tests/unit/providers/session-day-loop.test.ts` (extend with native
  and `end_phase` cases), provider adapter suites, season failure-class tests.
  Tip: `ScriptedProvider` already supports scripted errors — reuse it for the
  abort/timeout/list-failure fixtures before touching production code.

## Fidelity guardrails

- Do not "fix" native calls by disabling text parsing; both channels stay, with
  precedence native → text and explicit channel labels.
- Do not convert provider failures into retries inside this task; record them.
  Retry policy (if any) is a separate, explicitly evidenced decision.
- Timeout/abort changes must not alter scoring: they only change outcome
  classification and evidence, never NAV math.

## Risks / notes

- Widening the accepted protocol (native calls) changes model behavior on fixed
  seeds: expect transcript/golden movement; trailer it as comparability-affecting.
- Adapter SDKs differ in abort support — verify Ollama and OpenRouter paths
  separately; if one SDK cannot abort, document it and emulate with
  abandon-and-record rather than claiming cancellation.
