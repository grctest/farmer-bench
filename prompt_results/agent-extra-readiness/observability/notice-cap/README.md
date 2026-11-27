# Notice-cap farmer — audit index

Persona: an AI agent running a fixed-seed (`--seed 1`) season, provoking a notice burst and reading `noticeCount` beside the visible notice list, checking whether the last-100 id-sorted slice dropped a notice carrying an enabling tool.

## Overall verdict: WORKS WITH RESIDUAL GAP — count is honest, slice is actionable-first and id-sorted, but >100 actionable notices drop tool-bearing notices

`MAX_OBSERVED_NOTICES = 100` (`src/farmbench/engine/observe.ts#MAX_OBSERVED_NOTICES`, defined in `observe-views.ts:17`). The slice is **not** the naive "last 100 sorted by id" described in the prompt: `buildObservationTail` keeps the last 100 *actionable* notices first, fills remaining room with passive notices, then id-sorts the result (`observe-views.ts:2964-2989`). `noticeCount` is `state.notices.length` (`observe.ts:2449`) — the total, not an undercount. Residual gaps: with more than 100 actionable notices, enabling-tool notices are dropped (no severity field to prioritise), and `MACHINE_GROUNDED` has no enabling-tool mapping.

Evidence classes: **source-verified** and **runtime-probed** (seed-1 Node 26 type-stripping + Bun I/O shim; no Bun binary).

## Stage documents

`01-tool-exposure.md` … `08-evidence-and-settlement.md`, plus `findings-and-fixes.md`.

## Design docs read

`README.md`; `lat.md/core-primitives.md#Identifiers`; `lat.md/tools.md#Observations`; `lat.md/runner-internals.md#Observation and result caching`. No `plans/`, `deferred/` or test-doc folders were read.
