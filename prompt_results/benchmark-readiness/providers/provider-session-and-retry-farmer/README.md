# Provider-session and retry farmer

Audit of the provider day loop at `src/farmbench/providers`: does a provider day loop four phases within a bounded prompt budget, classify and retry only retryable provider errors, record telemetry honestly, and never let a provider failure crash the season?

Lens: `lat.md/providers.md` (§Provider contract, §Adapters, §Session loop, §Retries, telemetry, and evidence, §Prompt module), `lat.md/runner-internals.md#Failure classification`, `README.md`.

## Index

| Stage | Document |
| --- | --- |
| 1. Adapter contract | [01-adapter-contract.md](01-adapter-contract.md) |
| 2. Error taxonomy | [02-error-taxonomy.md](02-error-taxonomy.md) |
| 3. Redaction | [03-redaction.md](03-redaction.md) |
| 4. Transport | [04-transport.md](04-transport.md) |
| 5. Preflight | [05-preflight.md](05-preflight.md) |
| 6. Day loop | [06-day-loop.md](06-day-loop.md) |
| 7. Prompt budget | [07-prompt-budget.md](07-prompt-budget.md) |
| 8. Retries | [08-retries.md](08-retries.md) |
| 9. Failures | [09-failures.md](09-failures.md) |
| 10. Telemetry and parity | [10-telemetry-and-parity.md](10-telemetry-and-parity.md) |
| 11. Evidence | [11-evidence.md](11-evidence.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |

## Method

Read every non-test `lat.md` doc and root `README.md`; read the provider modules; ran deterministic in-process probes with `ScriptedProvider` and `MockProvider` (no live provider or network call), plus focused `bun test` runs.

## Headline results

Post-implementation verdict: the provider session and retry path is enforced end-to-end. The day loop, retry bound, abort handling, error classification, timeout semantics, harness-fault capture, prompt-budget floor, and failure attribution all hold; the two audit gaps and latent classification issue are fixed and covered by targeted tests.

- Fixed: a successful retry is now tagged with its `:retryN` request id and `retryAttempt` in the transcript and observer/telemetry event.
- Fixed: a provider-classified `CONTEXT_OVERFLOW` now yields day outcome `context_overflow` and `seasonFailureClass` `context_overflow`, preserving failure attribution.
- Fixed: `classifyProviderError` now reads `.message` from plain-object errors before falling back to `String(error)`.
- Fixed: the slow floor/overflow contract test no longer hits the default test timeout, and `comparePromptParity` now reports `parityHeld: false` for echoed prompt mismatches.

See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md) for evidence.

## Original audit headline (for history)

- The provider day loop, retry bound, abort handling, error classification, timeout semantics, harness-fault capture and prompt-budget floor all work.
- Two gaps were identified at audit time: a successful retry was not tagged with `:retryN`/`retryAttempt` in the transcript (only the failed attempt was), and a provider-classified `CONTEXT_OVERFLOW` yielded day outcome `provider_failure` rather than `context_overflow`. Both are now fixed.
- `classifyProviderError` ignored `.message` on plain-object errors (latent; now fixed).

## Deliverable location

`prompt_results/benchmark-readiness/providers/provider-session-and-retry-farmer/`
