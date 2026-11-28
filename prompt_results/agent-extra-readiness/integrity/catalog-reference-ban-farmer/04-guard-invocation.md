# Stage 4 — Guard invocation

Is `assertNoCatalogReferences` called on commit and reload?

**What works (`source-verified`).** Live caller chain: `dispatcher.ts#createSession:375`; `facade.ts:186` (create), `:236` (restore, pre-clone), `:246`, `:274` (endPhase), `:316-322` (tick exit after `detachCatalogReferences`). `restoreRun` deep-clones with `structuredClone` at `:237` and binds the catalog hash at `:229`. The prompt's suspected "missing on some state paths" seam is **not** present at phase boundaries.

**What is broken/missing (`source-verified`).** `invokeToolCore` (`dispatcher.ts:918`, used by both `invokeTool:883` and `invokeDirectTool` in `scripted.ts:1381`) does not call the guard (F2). A catalog object captured by a handler persists mid-session until a boundary.

**Fix.** Call the guard after each handler in `invokeToolCore` (cheap because of the WeakMap cache). See F2 in `findings-and-fixes.md`.
