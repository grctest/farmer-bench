# 03 — Idempotency under high call volume

**Result: HELD. Evidence label: source-verified** (no runtime probe).

## Design intent

Prompt expectation: reused `callId` + changed args cannot replay a stale result; duplicates do not double-post.

## Observed implementation

- `src/farmbench/runner/dispatcher.ts:808-826` — `idempotencyKey` hashes `{name, args (undefined-stripped), phase, day, yearIndex}` and appends `callId`; changed args produce a different key.
- `src/farmbench/runner/dispatcher.ts:872-876` — `invokeToolInternal` returns a cached envelope when the key is present.
- `src/farmbench/runner/dispatcher.ts:832-853` — `invokeTool` checks `wasCached` before applying budget-closure wrapping, so an identical retry returns the original cached result.
- `src/farmbench/runner/dispatcher.ts:1638-1643` — batch pre-computes cache keys for all calls to decide charging.

## Assessment

Content-addressed keys prevent stale replay and duplicate posting. Same latent bare-`callId` cache entries noted in the adversarial audit (`dispatcher.ts:935` etc.) apply here; they are rejection-only and are not consulted by `invokeToolInternal`.
