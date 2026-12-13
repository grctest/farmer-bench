---
lat:
  require-code-mention: true
---
# Integration test suite

Opt-in integration tests that exercise live providers end to end.

## live provider integration (opt-in)

Verifies live provider integration (opt-in): OpenRouter answers preflight, model listing and one probe request; opencode answers preflight, model listing and one probe request; Ollama answers preflight, model listing and one probe request.

Covers [[tests/integration/providers-live.test.ts]] with 3 tests.

These are the only tests that touch real credentials or a local Ollama instance: each case is `skipIf`-gated on `OPENROUTER_API_KEY` plus `FARMBENCH_LIVE_OPENROUTER_MODEL`, on `OPENCODE_API_KEY` plus `FARMBENCH_LIVE_OPENCODE_MODEL` (optionally with `FARMBENCH_OPENCODE_BASE_URL`), or on a reachable server with a discovered model. They drive [[src/farmbench/providers/openrouter.ts#OpenRouterProvider]], [[src/farmbench/providers/opencode.ts#OpencodeProvider]] and [[src/farmbench/providers/ollama.ts#OllamaProvider]] through `preflight`, `listModels` and one probe `invoke`, asserting non-empty text/model and non-negative usage so an adapter normalization or SDK wire-format regression cannot pass unnoticed. The 90-second and 120-second case timeouts bound a hung remote call. Mock and scripted adapters cover CI, so this suite is what catches live transport and schema drift; see [[providers#Adapters]] and [[providers#Retries, telemetry, and evidence]].
