# Provider Adapters

| File                                 | Implemented feature                                                                              |
| ------------------------------------ | ------------------------------------------------------------------------------------------------ |
| [types.ts](./types.ts)               | Provider-neutral request, response, tool-call, usage, error and capability contracts.            |
| [messages.ts](./messages.ts)         | Renders the canonical conversation into OpenAI-compatible and Ollama message shapes.             |
| [conversation.ts](./conversation.ts) | Accumulates the day conversation, bounds tool results and trims old rounds to the prompt budget. |
| [mock.ts](./mock.ts)                 | Deterministic mock provider for local and test workflows.                                        |
| [scripted.ts](./scripted.ts)         | Scripted adapter for deterministic evaluation-contract and season tests.                         |
| [ollama.ts](./ollama.ts)             | Local Ollama adapter with model listing, effective context and tool calls.                       |
| [opencode.ts](./opencode.ts)         | opencode OpenAI-compatible adapter with function tools, usage normalization and model listing.   |
| [openrouter.ts](./openrouter.ts)     | OpenRouter adapter with model/context metadata, tool calls, usage and latency.                   |
| [preflight.ts](./preflight.ts)       | Credential, model, context-window, and tool-schema preflight checks.                             |
| [session.ts](./session.ts)           | Full-day provider loop, prompt windows, failure classes and telemetry hooks.                     |
| [cli.ts](./cli.ts)                   | `farmbench models` discovery/preflight command with redacted failure diagnostics.                |

Adapters normalize provider-specific interactions at the boundary; they do not
own farm state or simulation rules. A scored run uses the same normalized
contract for OpenRouter, opencode, Ollama, scripted and mock adapters.
`farmbench models` reports configured adapters, preflight state and advertised
models without starting a season or exposing credentials. Live
OpenRouter/opencode/Ollama integration tests are opt-in; mock/scripted paths
cover the default test run.

## Provider session contract

- One conversation is assembled per simulated day, reflection window
  included, with a recorded prompt template hash, structured memory,
  current-day transcript and observation. Each round appends its prompt, the
  assistant turn and the tool results, so the model keeps its own history
  within the day; the next day starts a fresh conversation.
- The conversation is trimmed deterministically when it would exceed the
  prompt budget: older tool results shrink, then whole rounds fold into one
  summary message each, and the number of collapsed rounds is recorded.
- Context windows are discovered from model listings where available and
  recorded; prompts that exceed the window fail explicitly instead of being
  silently truncated.
- Provider failures, no-action responses, malformed output, interruption and
  harness errors are classified and retained in the transcript.
- Optional telemetry records inference-request start/completion evidence in the
  run store so incomplete attempts can be reconciled and scored at stop NAV.
- Prompt-parity checks compare recorded prompt fingerprints and detect adapters
  that echo a different prompt than the one the runner built.
- Optional observability levels and prompt/interface perturbations are applied
  only at the provider boundary; canonical calls and farm state are unchanged.

**Plan fit:** provider abstraction and security requirements are in
[Plan 12 §4](../../../plans/12-architecture.md) and
[Plan 17 §§1, 6, and 8](../../../plans/17-implementation-spec.md). Acceptance is
tracked under M10 in [Plan 18](../../../plans/18-programming-todo-plan.md).
