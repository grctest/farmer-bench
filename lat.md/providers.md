# Providers

Provider adapters normalize model I/O at the boundary; the session loop turns one model into one simulated day.

Adapters never touch farm state or simulation rules. Everything model-specific — retries, timeouts, tool-call parsing, telemetry — is confined here and recorded as evidence. See [[tools#Observations]] for what models are shown.

## Provider contract

One request/response contract covers text, tool calls, usage, latency, and classified errors.

[[src/farmbench/providers/types.ts#ProviderAdapter]] is the adapter interface, with [[src/farmbench/providers/types.ts#ProviderRequest]] and the response carrying text, tool calls, and usage. [[src/farmbench/providers/types.ts#ProviderError]] plus [[src/farmbench/providers/types.ts#classifyProviderError]] map HTTP and transport failures onto stable codes, and [[src/farmbench/providers/types.ts#redactProviderText]] strips credentials from diagnostics.

## Adapters

Live, local, scripted, and mock adapters share the same normalized behavior.

[[src/farmbench/providers/openrouter.ts#OpenRouterProvider]] and [[src/farmbench/providers/ollama.ts#OllamaProvider]] call remote and local models, while [[src/farmbench/providers/scripted.ts#ScriptedProvider]] and [[src/farmbench/providers/mock.ts#MockProvider]] support deterministic tests. [[src/farmbench/providers/transport.ts#withProviderTimeout]] bounds calls and [[src/farmbench/providers/preflight.ts#preflightProvider]] verifies credentials and capabilities before a season.

## Session loop

A provider day loops phases and rounds with fresh prompts, bounded retries, and explicit failure outcomes.

[[src/farmbench/providers/session.ts#runProviderDay]] assembles prompts with [[src/farmbench/providers/session.ts#buildDayPrompt]], sized by [[src/farmbench/providers/session.ts#discoverObservationChars]]. Tool calls are parsed by [[src/farmbench/providers/session.ts#parseToolCallsFromText]], prompt identity is pinned by [[src/farmbench/providers/session.ts#PROMPT_TEMPLATE_HASH]], and parity is checked by [[src/farmbench/providers/session.ts#comparePromptParity]].

## Fidelity and perturbation

Observability and perturbation change what the model sees, never canonical state.

[[src/farmbench/runner/observability.ts#applyObservability]] applies partial-observability levels at the prompt boundary, and the perturbation profile rewrites names and field labels while translating calls back. Stance is a prompt-only conduct label, keeping fairness evidence explicit in [[validity#Publication gates]].

## Retries, telemetry, and evidence

Retries are bounded, aborts respected, and every attempt leaves transcript evidence.

[[src/farmbench/providers/session.ts#ProviderDayOptions]] carries retry and telemetry knobs, and [[src/farmbench/providers/session.ts#ProviderDayResult]] records usage, failures, and degraded context. [[src/farmbench/providers/session.ts#compareToolSchemaParity]] catches adapter schema drift, while [[src/farmbench/providers/transport.ts#DEFAULT_PROVIDER_TIMEOUT_MS]] bounds calls.
