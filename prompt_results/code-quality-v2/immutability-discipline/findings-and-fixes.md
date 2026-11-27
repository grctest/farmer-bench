# Findings and fixes — immutability discipline

Severity-ranked, proposals only. No repository file was changed.

## F1 — LOW — `snapshot()` does not cache the whole snapshot as documented

**Evidence (source-verified):** `lat.md/design-decisions.md:29-33` says "`snapshot` caches by state identity" and links `[[src/farmbench/engine/facade.ts#snapshot]]`. Current `facade.ts:385-393` caches only NAV via `navSnapshot` (`NAV_CACHE`, `:42,372-383`) and recomputes `stateHash(run.state)` on every call. `stateHash` (`:397-399`) uses `canonicalHashCached`, which delegates to the non-cached `canonicalHash` (`core/canonical.ts:53-55`).

**Exact fix:** rewrite `lat.md/design-decisions.md:31-33` to say: "NAV is cached by state identity in `NAV_CACHE`; `snapshot()` recomputes `stateHash` via the non-cached canonical hash so an in-place mutation cannot report a stale digest. The dispatcher's `snapshotCached` caches the full snapshot by state identity." Optionally rename `canonicalHashCached` to `canonicalHashUncached` (with a re-export alias) so the name stops implying a cache; that is an API-surface change requiring `api:check` revalidation.

## F2 — MEDIUM — dispatcher envelope hash cache relies on unenforced nested immutability

**Evidence (source-verified):** `src/farmbench/runner/dispatcher.ts:580-584` computes `envelopeStateHash` with `canonicalStringifyCached` (identity-keyed subtree WeakMap at `core/canonical.ts:15-27,98-99,158`). `snapshotCached` (`:587-612`) keys the whole cached snapshot only on `session.run.state` identity. If any tool handler mutated a nested object in place under the same root state, subsequent envelopes would reuse the old subtree strings and report a stale `stateHash`. Step-1 scan found **0** direct `state.<field>.push/splice` sites and `state-immutability.test.ts` passed (runtime-probed), so this is a latent invariant, not an observed failure. `facade.ts#stateHash` deliberately avoids the same risk.

**Exact fix:** in `src/farmbench/runner/dispatcher.ts`, change `envelopeStateHash` to use `canonicalStringify` (non-cached) instead of `canonicalStringifyCached`, accepting the extra serialization cost on the envelope path. Alternatively, add a regression test at `tests/unit/runner/envelope-cache.test.ts` that mutates a nested field on a cloned state and asserts the envelope hash changes, then keep the cache only if the test passes. Do not change canonical bytes, field order or tool result codes.

## F3 — LOW — guardrail: conditional key omission must survive future refactors

**Evidence (source-verified + runtime-probed):** `core/canonical.ts:139-157` omits absent keys; `dispatcher.ts:638-647` and `session-snapshot.ts:93-98` use conditional spreads; `bun run golden` EXIT=0. No current violation.

**Exact fix:** none now. When implementing F2 or any spread rewrite, preserve `{ ...state, ...(cond ? { key: value } : {}) }` form and re-run `bun run golden` + `bun run reference:check`. Never replace an absent key with `undefined`.
