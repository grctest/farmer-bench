# Stage 8 — Evidence and settlement

Does a fixed-seed year show state unaffected by catalog edits, or can a held reference mutate stored runs?

**What works (`source-verified`).** `assertNoCatalogReferences` is live on create, restore (pre/post clone), tick entry/exit and session creation; `restoreRun` binds `catalog.hash`; `hashCatalogBundle` gives a stable canonical hash. The prompt's "guard advisory or missing on some state paths" suspicion is false for the loaded bundle.

**What is broken/missing (`source-verified`).** (a) Identity-only detection against the currently loaded bundle (F1); (b) no guard inside `invokeToolCore` (F2); (c) no agent-facing binding/reference count (F3); (d) no catalog hash per snapshot row (F4). Evidence labels: `source-verified` for F1–F4; **no `runtime-probed` claim** (`bun` unavailable; Node 26 only).

**Fix.** F1–F4 in `findings-and-fixes.md`, then re-run the fixed-seed probe with `bun` available.
