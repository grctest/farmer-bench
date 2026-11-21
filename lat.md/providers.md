# Providers

Provider adapters normalize model I/O at the boundary; the session loop turns one model into one simulated day.

Adapters never touch farm state or simulation rules. Everything model-specific — retries, timeouts, tool-call parsing, telemetry — is confined here and recorded as evidence. See [[tools#Observations]] for what models are shown.

## Provider contract

One request/response contract covers text, tool calls, usage, latency, and classified errors.

[[src/farmbench/providers/types.ts#ProviderAdapter]] is the adapter interface, with [[src/farmbench/providers/types.ts#ProviderRequest]] and the response carrying text, tool calls, and usage. [[src/farmbench/providers/types.ts#ProviderError]] plus [[src/farmbench/providers/types.ts#classifyProviderError]] map HTTP and transport failures onto stable codes, and [[src/farmbench/providers/types.ts#redactProviderText]] strips credentials from diagnostics. [[src/farmbench/providers/types.ts#promptFingerprint]] pins prompt identity, and [[src/farmbench/providers/types.ts#usageFromTotal]] with [[src/farmbench/providers/types.ts#splitUsage]] normalize token accounting across adapters.

## Adapters

Live, local, scripted, and mock adapters share the same normalized behavior.

[[src/farmbench/providers/openrouter.ts#OpenRouterProvider]] and [[src/farmbench/providers/ollama.ts#OllamaProvider]] call remote and local models, while [[src/farmbench/providers/scripted.ts#ScriptedProvider]] and [[src/farmbench/providers/mock.ts#MockProvider]] support deterministic tests. [[src/farmbench/providers/transport.ts#withProviderTimeout]] bounds calls and [[src/farmbench/providers/preflight.ts#preflightProvider]] verifies credentials and capabilities before a season. [[src/farmbench/providers/transport.ts#resolveTimeoutMs]] resolves an explicit timeout against the default, and [[src/farmbench/providers/preflight.ts#checkProvider]] is the single-probe entry point.

## Session loop

A provider day loops phases and rounds with fresh prompts, bounded retries, and explicit failure outcomes.

[[src/farmbench/providers/session.ts#runProviderDay]] assembles prompts with [[src/farmbench/providers/prompt.ts#buildDayPrompt]], sized by [[src/farmbench/providers/session.ts#discoverObservationChars]]. Tool calls are parsed by [[src/farmbench/providers/prompt.ts#parseToolCallsFromText]], prompt identity is pinned by [[src/farmbench/providers/prompt.ts#PROMPT_TEMPLATE_HASH]], and parity is checked by [[src/farmbench/providers/session.ts#comparePromptParity]].

## Fidelity and perturbation

Observability and perturbation change what the model sees, never canonical state.

[[src/farmbench/runner/observability.ts#applyObservability]] applies partial-observability levels at the prompt boundary, and the perturbation profile rewrites names and field labels while translating calls back. Stance is a prompt-only conduct label, keeping fairness evidence explicit in [[validity#Publication gates]].

## Retries, telemetry, and evidence

Retries are bounded, aborts respected, and every attempt leaves transcript evidence.

[[src/farmbench/providers/session.ts#ProviderDayOptions]] carries retry and telemetry knobs, and [[src/farmbench/providers/session.ts#ProviderDayResult]] records usage, failures, and degraded context. [[src/farmbench/providers/session.ts#compareToolSchemaParity]] catches adapter schema drift, while [[src/farmbench/providers/transport.ts#DEFAULT_PROVIDER_TIMEOUT_MS]] bounds calls.

## Prompt module

Prompt assembly and tool-call parsing are isolated from the provider day loop.

[[src/farmbench/providers/prompt.ts#buildDayPrompt]] builds the prompt window, [[src/farmbench/providers/prompt.ts#parseToolCallsFromText]] parses fenced calls, and [[src/farmbench/providers/prompt.ts#providerToolsForSession]] projects phase-available schemas. [[src/farmbench/providers/prompt.ts#CHARS_PER_TOKEN]] and [[src/farmbench/providers/prompt.ts#PROMPT_TEMPLATE_HASH]] are re-exported from the session for compatibility. [[src/farmbench/providers/prompt.ts#buildDayPrompt]] also appends a compact core-tool argument cheat-sheet for the common farming mutations every round — including the `machine_id` and `operator` that activate crop work orders, and an evening-only reminder for `sell_spot` — and names an active reflection phase so the agent knows to reflect before farming again and states that Night is non-interactive with evening pre-commitment; [[src/farmbench/providers/prompt.ts#PROMPT_TEMPLATE_VERSION]] versions the template independently of its hash. The template protocol lines also state the load-bearing rules a text-only caller cannot infer from argument names: work orders need both `machine_id` and `operator`, machine-breakdown pauses need `repair_machine` then `activate_work_order`, planting needs the crop window and `frostOverride`, reflection blocks `end_phase`, and reads consume per-phase rounds so they should be batched. The cheat-sheet additionally covers `activate_work_order`, `store_grain`, `haul_load` and `schedule_delivery` arguments. Today's transcript is bounded to the last five entries and omits per-entry prompt fingerprints; the text `Available tools:` line lists at most 200 names while native tool schemas carry the complete surface. Together these keep the richer observation inside the default 12k-character window. Tool-call transport uses [[src/farmbench/providers/session.ts#ToolCallChannel]], with telemetry held in [[src/farmbench/providers/session.ts#ProviderTelemetry]] and previews bounded by [[src/farmbench/providers/session.ts#MAX_RESPONSE_PREVIEW_CHARS]].
