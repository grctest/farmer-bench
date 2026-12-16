---
lat:
  require-code-mention: true
---
# Provider unit tests

Unit tests for provider adapters, transport, preflight checks, and session behavior.

## OpenRouter/Ollama SDK-behavior parity

Verifies OpenRouter/Ollama SDK-behavior parity: same request normalizes to the same contract; equivalent failures classify into the same error taxonomy.

Covers [[tests/unit/providers/openrouter-ollama-parity.test.ts]] with 4 tests.

## native provider tool calls are preferred over text

Verifies native provider tool calls are preferred over text: native get_observation executes with a native channel label.

Covers [[tests/unit/providers/protocol-fidelity.test.ts]] with 1 test.

## core tool argument cheat-sheet

Verifies the provider prompt names the core mutation arguments for text-protocol models without overflowing the default window.

Covers [[tests/unit/providers/protocol-fidelity.test.ts]] with 1 test.

## round_budget is a distinct failure class

Verifies round_budget is a distinct failure class: season mapping preserves round_budget instead of no_action_response.

Covers [[tests/unit/providers/protocol-fidelity.test.ts]] with 1 test.

## explicit observation budgets report tokens correctly

Verifies explicit observation budgets report tokens correctly: 12_000 chars is ~3_000 tokens, not 48_000.

Covers [[tests/unit/providers/protocol-fidelity.test.ts]] with 1 test.

## abort and timeout propagate to provider requests

Verifies abort and timeout propagate to provider requests: adapter receives an AbortSignal for every request; timeout aborts the in-flight request.

Covers [[tests/unit/providers/protocol-fidelity.test.ts]] with 2 tests.

## provider observer events match batch outcomes

Verifies provider observer events match outcomes: a misplaced phase call is rejected as a structured envelope without ending the day or emitting an agent failure.

Covers [[tests/unit/providers/protocol-fidelity.test.ts]] with 1 test.

## model listing failures are errors, not silent defaults

Verifies model listing failures are errors, not silent defaults: preflight fails when listing throws; discovery records the listing-error fallback source.

Covers [[tests/unit/providers/protocol-fidelity.test.ts]] with 2 tests.

## prompt windows are honest about truncation

Verifies prompt windows are honest about truncation and reflection: buildDayPrompt carries no always-false truncated flag; overflow is explicit; reflection phases are named in the next prompt.

Covers [[tests/unit/providers/protocol-fidelity.test.ts]] with 3 tests.

## prompt parity ignores channel-neutral fields

Verifies prompt parity ignores channel-neutral fields: parity holds across identical recorded days.

Covers [[tests/unit/providers/protocol-fidelity.test.ts]] with 1 test.

## OpenRouter adapter contract

Verifies OpenRouter adapter contract: normalizes text, nested tool calls, usage, context and preflight; classifies errors and fails closed without credentials.

Covers [[tests/unit/providers/provider-contract.test.ts]] with 2 tests.

## Ollama adapter contract

Verifies Ollama adapter contract: normalizes chat, tool calls, context, and preflight; reads show metadata; uses the serving context when unpinned; reports unreachable servers.

Covers [[tests/unit/providers/provider-contract.test.ts]] with 4 tests.

## opencode adapter contract

Verifies opencode adapter contract: normalizes OpenAI-compatible text, tool calls, usage and preflight; maps tools into the request; preserves call ids; redacts its key; lists models; classifies errors and fails closed without credentials.

Covers [[tests/unit/providers/opencode-contract.test.ts]] with 7 tests.

## provider message rendering

Verifies provider message rendering: the conversation is preferred over the single prompt; OpenAI-compatible roles, tool calls and tool results render with string arguments; Ollama renders object arguments and tool names.

Covers [[tests/unit/providers/messages.test.ts]] with 3 tests.

## scripted provider and preflight matrix

Verifies scripted provider and preflight matrix: mock provider reports deterministic model and preflight metadata; replays scripted turns and fails explicit provider errors.

Covers [[tests/unit/providers/provider-contract.test.ts]] with 5 tests.

## provider session contracts

Verifies provider session contracts: records telemetry, failure class and request identity; honours operator interruption without retrying or resuming.

Covers [[tests/unit/providers/provider-contract.test.ts]] with 4 tests.

## provider-day observability and perturbation

Verifies provider-day observability and perturbation: renamed tool aliases translate back without changing state parity; prompt observation carries the selected fidelity level but no seed or secrets.

Covers [[tests/unit/providers/provider-observability.test.ts]] with 4 tests.

## provider-neutral helpers and mock adapter paths

Verifies provider-neutral helpers and mock adapter paths: normalizes usage, redacts secrets, classifies errors and fingerprints; mock provider honours max tokens and default metadata.

Covers [[tests/unit/providers/provider-paths.test.ts]] with 2 tests.

## provider error taxonomy branches

Verifies that numeric status, message fallback, and Retry-After shapes map to stable provider codes with the documented retryability.

Covers [[tests/unit/providers/provider-paths.test.ts]] with 5 tests.

## OpenRouter adapter branch paths

Verifies OpenRouter adapter branch paths: handles string content, snake-case usage and tool-call envelopes; reads alternate model-list shapes and throws classified listing errors.

Covers [[tests/unit/providers/provider-paths.test.ts]] with 3 tests.

## Ollama adapter branch paths

Verifies Ollama adapter branch paths: handles alternative tool-call args, model names and missing fields; classifies timeout and invalid list responses.

Covers [[tests/unit/providers/provider-paths.test.ts]] with 2 tests.

## scripted and preflight branch paths

Verifies scripted and preflight branch paths: supports function script steps and exhaustion defaults; warns when an adapter cannot list models and fails on required tools.

Covers [[tests/unit/providers/provider-paths.test.ts]] with 2 tests.

## provider session helper branch paths

Verifies provider session helper branch paths: discovers explicit, model and default observation windows; parses bare, fenced, malformed and envelope tool-call text.

Covers [[tests/unit/providers/provider-paths.test.ts]] with 3 tests.

## durable provider telemetry

Verifies durable provider telemetry: records request start and failed completion for stop-point analysis; records completed requests for successful provider calls.

Covers [[tests/unit/providers/provider-telemetry.test.ts]] with 2 tests.

## providers

Verifies providers: mock provider responds; openrouter requires api key.

Covers [[tests/unit/providers/provider.test.ts]] with 3 tests.

## provider session day loop

Verifies provider session day loop: scripted days replay identically, fixtures cover every phase, harness faults fail closed, and the day conversation accumulates turns, carries reflection, and collapses old rounds at the prompt budget.

Covers [[tests/unit/providers/session-day-loop.test.ts]] with 12 tests.

## session prompt model boundary

Verifies session prompt model boundary: day prompts contain no seed, secret, or hidden-state markers; native tool schemas contain no seed, secret, or hidden-state keys.

Covers [[tests/unit/providers/session-prompt-boundary.test.ts]] with 2 tests.

## provider tool-schema parity

Verifies provider tool-schema parity: identical schema sets hold parity; divergent input schemas are flagged by tool name.

Covers [[tests/unit/providers/session-schema-parity.test.ts]] with 4 tests.

## p0-prompt-pipeline

Verifies prompt alert slice: keeps highest-severity alerts, dedupes ids, and counts dropped alerts; deadline enabling tools are visible in the 200-name tool slice; a configured floor cuts with a marker and retains critical context.

Covers [[tests/unit/providers/p0-prompt-pipeline.test.ts]] with 4 tests.

## prompt-observation-parity

Verifies prompt observation parity: the prompt publishes the same weather and tick set as get_observation.

Covers [[tests/unit/providers/prompt-observation-parity.test.ts]] with 1 tests.
