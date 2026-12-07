# Findings and fixes

## Resolved since prior audit

No prior audit folder exists under `prompt_results/` for this prompt; nothing to resolve.

## F1 — Combustion-spread dust cleanup has no live caller (Medium)

- Evidence class: **source-verified**.
- Symbol: `cleanStorageStructure` (`src/farmbench/engine/infrastructure-assets.ts:2103`); no caller in `src/farmbench` (grep). Combustion spread is live (`applyStorageCombustionNight`, `:2793`, called `:3289`) and damages barn/shed structures and posts liability (`:2880-2918`).
- Why it matters: the N8 recovery in this prompt ("cleanStorageStructure cost and isolation post once") cannot be exercised by an agent; dust keeps driving future explosions.
- Exact fix: expose `cleanStorageStructure` through a public tool (e.g. `manage_forage`/`manage_storage` action) and assert idempotent single post.
- Positive regression: dirty structure → cleanup tool → dust cleared, one cost posted.
- Negative regression: second cleanup → no second post.

## F2 — Implement-specific (roller/mulcher) consequences not fully traced (Low, scope note)

- Evidence class: **source-verified** (catalog only) / **not re-probed**.
- The roller (`equipment.json:555`) and mulcher (`:582`) exist as catalog implements, but their misuse/cover-termination consequences were not traced end-to-end in this audit. No gap is asserted; this is an explicit coverage limit.
- Fix: extend an audit with `terminateIntercrop`/cover paths before claiming full coverage.
