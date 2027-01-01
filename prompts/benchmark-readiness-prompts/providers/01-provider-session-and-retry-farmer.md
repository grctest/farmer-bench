# Prompt: The provider-session and retry farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: a provider day loops four phases within a bounded prompt budget, classifies and retries only retryable provider errors, records telemetry honestly, and never lets a provider failure crash the season**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the provider session surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/providers.md#Provider contract` — adapter interface, error taxonomy, redaction and usage normalization.
- `lat.md/providers.md#Adapters` — the concrete adapters and their preflight/transport contract.
- `lat.md/providers.md#Session loop` — the morning→night phase loop, prompt budget, retries and failures.
- `lat.md/providers.md#Retries, telemetry, and evidence` — retry knobs, telemetry errors and parity helpers.
- `lat.md/providers.md#Prompt module` — prompt assembly, tool projection and tool-call parsing.
- `lat.md/runner-internals.md#Failure classification` — how a provider failure reaches a season failure class.

From these documents first, understand how a provider day and its prompt/telemetry loop are supposed to work, and what "provider errors end the day, never the season" must guarantee.

## 2. Audit objective

Audit the provider session path with deterministic in-process providers. Do not invoke a live remote provider or spend tokens without explicit operator authorization; use `ScriptedProvider` and `MockProvider` to simulate tool calls, malformed responses and typed errors. Exercise a normal day, a retryable error at `maxProviderRetries` 0 vs 2, a context-overflow classification, a malformed text-only response, a harness exception in a tool batch, and prompt-budget overflow. Confirm retries happen only for retryable errors and only up to the configured bound, and that a day always returns an outcome. The audit is not about farm profitability; it is about whether the provider day loop, retry policy and evidence are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real loop/outcome effect, not a notice-only result):

1. **Adapter contract** — does `ProviderAdapter` normalize text, tool calls, usage and classified errors without touching farm state?
2. **Error taxonomy** — does `classifyProviderError` map the seven documented codes and mark only rate-limit/timeout retryable, preserving `Retry-After`?
3. **Redaction** — does `redactProviderText` strip documented key/token shapes and configured secrets before diagnostics?
4. **Transport** — does `withProviderTimeout` honour the operator abort, the explicit/default timeout and cleanup?
5. **Preflight** — do `preflightProvider`/`checkProvider` verify credentials, model listing, context window and tool-schema compatibility before a season?
6. **Day loop** — does `runProviderDay` walk morning→night from `PHASE_WINDOWS`, end on the day change and record `simulatedDays` for multi-day sleeps?
7. **Prompt budget** — do context sizing, `MAX_PROMPT_TOOL_NAMES`, `MIN_USABLE_PROMPT_CHARS` and `truncatePromptToFloor` keep prompt contents honest and disclose cut/kept critical alerts?
8. **Retries** — are retries opt-in via `maxProviderRetries` (default 0), bounded with backoff, recorded as distinct `:retryN` requests, and skipped on abort?
9. **Failures** — do provider errors, malformed responses (`no_action_response`) and harness exceptions produce explicit outcomes/codes rather than throws?
10. **Telemetry and parity** — are telemetry errors best-effort (`telemetryErrors`) and parity checks (`compareToolSchemaParity`, `comparePromptParity`) advisory rather than gates?
11. **Evidence** — does a scripted provider run produce observable proof that retries, errors and the day loop work, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the provider session helpers are wired and enforce their contract. Specifically verify:

- `src/farmbench/providers/types.ts#ProviderAdapter`, `#classifyProviderError`, `#redactProviderText`, `#usageFromTotal`, `#splitUsage`, `#requestFingerprint`, `#promptFingerprint`
- `src/farmbench/providers/transport.ts#withProviderTimeout`, `#resolveTimeoutMs`, `#DEFAULT_PROVIDER_TIMEOUT_MS`
- `src/farmbench/providers/preflight.ts#preflightProvider`, `#checkProvider`
- `src/farmbench/providers/session.ts#runProviderDay`, `#ProviderDayOptions`, `#ProviderDayResult`, `#ProviderTelemetry`, `#TranscriptEntry`, `#ToolCallChannel`, `#compareToolSchemaParity`, `#comparePromptParity`
- `src/farmbench/providers/prompt.ts#buildDayPrompt`, `#parseToolCallsFromText`, `#truncatePromptToFloor`, `#visibleToolNames`, `#selectPromptAlerts`, `#CHARS_PER_TOKEN`, `#PROMPT_TEMPLATE_HASH`
- `src/farmbench/providers/conversation.ts#trimConversation`, `#conversationEvidence`, `#appendBatchResults`
- `src/farmbench/providers/scripted.ts#ScriptedProvider`, `src/farmbench/providers/mock.ts#MockProvider`
- Confirm a provider error ends the day rather than throwing out of `runProviderDay`, and that retry counts are bounded.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on provider adapters, the day loop, prompt budget and retry/failure evidence. Do not audit farm mechanics beyond what a provider day drives. Do not weaken a retry bound, error classification or redaction test; report the gap instead. Expected classified failures are successful outcomes; a crash or silent retry is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/providers/provider-session-and-retry-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the provider loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed scripted-provider run showing the observed result.
