# 9. Logging/metadata

## Contract
Logging/settings fields described by the docs are actually emitted or consumed; no phantom settings (`lat.md/public-api.md#Logging`).

## Evidence
- Code: `src/farmbench/logging.ts#createLogger` implements level filtering (10/20/30/40), JSONL emission, redaction of configured secrets, best-effort sink.
- Code: `src/farmbench/settings.ts` exposes the documented `FARMBENCH_*` variables and Ollama endpoint settings.
- Command run: `bun run smoke --seed 1` emitted a structured log line (`level: "info", message: "smoke_completed"`).

## What works
- Structured logging and secret redaction are live; settings fields correspond to consumed values.

## Gaps
- No phantom settings observed. (A full audit of every logging context field was out of scope.)

## Fix
- None.

