# Stage 7 — Long-season check

Does a fixed-seed season keep state decoupled from catalog edits throughout?

**What works (`source-verified`).** The guard chain (createSession → endPhase → tick exit → restore) runs every phase/tick boundary; `detachCatalogReferences` clones shared objects at the tick boundary (`facade.ts:316-321`). Across a 365-day season, no source path embeds a live catalog object from the loaded bundle.

**What is broken/missing.** The guard's identity-only nature (F1) and the absence of a per-invoke guard (F2) mean a mid-session capture from another bundle instance is not detected or detached until a boundary. No `runtime-probed` fixed-seed result is claimed — `bun` is unavailable here (Node 26 only).

**Fix.** F1/F2 in `findings-and-fixes.md`; then re-run a fixed-seed `--seed 1` catalog-edit probe with `bun` available.
