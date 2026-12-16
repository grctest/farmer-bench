# Stage 3 — Call translation

Question: does `translatePerturbedCall` restore the canonical tool name and every argument field name exactly?

## What works

- `src/farmbench/runner/perturbation.ts#translatePerturbedCall` copies args, converts `area_hectares`/`areaHectares` to `acres` and deletes the metric keys, optionally converts `AREA_KEYS` when `unitsHint` is set, reverses key order for `reordered`, and returns `{ name: canonicalToolName(...), args, callId? }` (source-verified, lines 180–201).
- Argument *names* are never changed by the perturbation profiles, so there is nothing to restore beyond the hectare keys; unknown tool names are preserved so the dispatcher can still return `UNKNOWN_TOOL`.
- The live caller is `src/farmbench/providers/session.ts#runProviderDay` line 1111, before dispatch and before argument hashing.

## What is broken or missing

- `unitsHint` is never true in production: session.ts calls `translatePerturbedCall(call, options.perturbation)` with the default false. So a model that supplies hectares under an `acres`-named key is not converted; only `area_hectares` is (F3).
- `reordered` reverses object keys, which JS treats as unordered; the translation is a no-op semantically (F4).

## Evidence

- Source-verified: `perturbation.ts` lines 142–201; `session.ts` line 1111.
