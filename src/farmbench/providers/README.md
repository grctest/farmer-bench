# Provider Adapters

| File                             | Implemented feature                                                      |
| -------------------------------- | ------------------------------------------------------------------------ |
| [types.ts](./types.ts)           | Provider-neutral request, response, tool-call, and capability contracts. |
| [mock.ts](./mock.ts)             | Deterministic mock provider for local and test workflows.                |
| [ollama.ts](./ollama.ts)         | Adapter for local Ollama chat inference.                                 |
| [openrouter.ts](./openrouter.ts) | Adapter for OpenRouter chat inference and provider responses.            |

Adapters normalize provider-specific interactions at the boundary; they do not own farm state or simulation rules. Provider integration is not yet a complete end-to-end N×M evaluation workflow.

**Plan fit:** provider abstraction and security requirements are in [Plan 12 §4](../../../plans/12-architecture.md) and [Plan 17 §§1, 6, and 8](../../../plans/17-implementation-spec.md). Integration and acceptance remain tracked under M10 in [Plan 18](../../../plans/18-programming-todo-plan.md).
