# Async correctness — re-audit (current source)

Read-only re-audit of promise handling, typed rejection handling, ordering, and wall-clock isolation. All prior findings were re-checked against current source.

**Verdict:** `bun run floating-promises` is green and no promise is discarded. Two real gaps remain: two `void` calls discard synchronous pure results, and the provider session still normalizes caught values inline at eight sites (one with a hard-coded fallback). Aggregate/test gates are red for unrelated reasons.

Key documents: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md). No repository file was changed.
