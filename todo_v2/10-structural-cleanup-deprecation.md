# 10 — Structural cleanup: split by ownership, deprecate (never delete) the surface

Sources: CS-3, CS-10, CS-12, CS-13, CS-14 · PB-5, PB-6, PB-10, PB-11, PB-12.

## Goal

Small modules with one owner each, a narrow versioned public surface reached by
deprecation (not deletion), shared helpers instead of duplicated logic, named
limits instead of magic numbers, and honest placeholder gating. After this task
the codebase is easier to change *and* every old import path still works or
fails with a migration pointer.

## Background (as-is)

- God files/mega-functions: `tools/registry/finance.ts` (1,496),
  `tools/registry/markets.ts` (1,281), `tools/registry/observe.ts` (1,220),
  `tools/registry/machinery.ts` (1,200), `tools/registry/labor.ts` (1,172),
  `tools/registry/advanced-systems.ts` (1,159), `runner/dispatcher.ts` (1,192),
  `runner/results.ts` (1,165), `runner/lifecycle-drivers.ts` (1,132), and
  `manageLivestock` (~1,100-line dispatch in
  `tools/livestock/registry-livestock.ts:56-1152`).
- `index.ts` (1,282) + `public-engine.ts` (1,079) re-export nearly the whole
  engine: every internal rename is a breaking change; tree-shaking/docs suffer.
- Catalog modules (`calendar.ts:57-80`, `grain-handling`, `human-baselines`,
  `land-auctions`, `management-zones`, `negotiation`, `supply-shocks`, …)
  compile validators directly via `sharedAjv` instead of using
  `validateCatalogValue` (`catalog/validate.ts:26-47`), with per-module error
  formatting.
- Magic/env policy: `64*1024` args, 12 calls/round, duplicated `365`,
  `12_000` fallback chars, `FARMBENCH_VALIDATE=always` changing validation
  behavior (`engine/facade.ts:206-212`).
- Placeholders: `observe.ts:1106-1109` hard-coded `{ fatigue: 0, stress: 0 }`;
  `NOT_IMPLEMENTED` registrations (`advanced-systems.ts:1139-1156`,
  `foundation.ts:410-419`).
- Comment style: many `Structured X exchanged between X callers` comments restate
  names; real contracts (units, ownership, hazards) sometimes live only in tests.

## End state

1. Domain splits along ownership (suggested, adjust to fit):
   `tools/registry/finance/{credit,filings,contracts,reads}.ts`,
   `tools/livestock/actions/{sell,cull,breed,health}.ts`,
   `runner/session/{batch,persistence,budget}.ts`. Each split is a verbatim move
   first, behavior change second (none in this task except the deprecations
   below). Mega-dispatch `if/else` chains become data-driven tables where the
   table already exists.
2. Public surface: versioned facade + deprecated aliases. Internal imports
   migrate to narrow modules first; barrels keep re-exporting with
   `@deprecated` markers + an inventory test that fails on *removals* but only
   warns on additions. No import path disappears in this task.
3. All catalog loaders use `validateCatalogValue` (one formatter); `sharedAjv`
   stays the single instance.
4. `RunLimits` value object (`maxToolCallsPerRound`, `maxArgsBytes`,
   `defaultObservationChars`, `daysPerCropYear`) threaded from CLI; validation
   policy explicit in `RunTickOptions` + recorded in provenance (env keeps
   operator concerns only: paths, credentials, log level, concurrency).
5. Placeholders gated: real reads where sources exist, else stable
   `NOT_IMPLEMENTED { reason, plannedVersion }`, excluded from provider schema
   until wired, visible to CLI/tests. Zero fabricated constants in agent-visible
   reads (grep `{ fatigue: 0` gone).
6. Comments enriched in place (repo policy — no deletions): units, ownership,
   invariants, hazards with test references. Pure name-restatements get a
   contract sentence, not removal.

## Step plan

1. Inventory the public surface first: generate the export list of `index.ts` /
   `public-engine.ts` and mark each symbol keep-facade / deprecate-alias /
   internal. This table is the migration checklist; review it before moving code.
2. Split mechanically: move code verbatim, keep all tests green, *then* extract
   shared helpers (PB-6: one spray/label-adjacent helper already done in 06;
   here unify remaining duplicated domain math). One domain per change; run
   `bun run check` + targeted suites after each.
3. Migrate internal imports to narrow modules; add `@deprecated` re-exports +
   the removal-vs-addition inventory test.
4. Consolidate catalog validation + introduce `RunLimits` + gate placeholders +
   enrich comments in the touched modules.
5. Re-run the full suite + golden fixtures; any hash movement gets a trailer
   (splits should be behavior-preserving, so movement here means a bad split —
   investigate, don't trailer-and-go).

## Acceptance criteria

- [ ] Export inventory reviewed; no import path removed (test fails on removal,
      warns on addition).
- [ ] Internal code imports narrow modules (grep shows barrels referenced only
      by tests/external entry points + deprecated re-exports).
- [ ] All catalog loaders route through `validateCatalogValue` (grep
      `sharedAjv.compile` outside `validate.ts` clean).
- [ ] `RunLimits` threaded; no simulation-semantics env var remains (grep
      `FARMBENCH_VALIDATE` shows only the explicit option mapping + docs).
- [ ] No fabricated-zero agent reads; placeholders gated with reason+version.
- [x] `bun run check` + `bun test` green (no behavior-change trailers; the placeholder gating and owner-status wiring are intentional, tested changes)
      (any trailer here is a red flag, not routine).

## Verification

- `bun run check` + `bun test`.
- Targeted: registry inventory test (extend
  `tests/unit/tools/registry-inventory.test.ts`), catalog suites, orphan-module
  architecture check (`bun run arch`, `bun run orphans`).
  Tip: do the splits on a branch with per-domain commits; bisecting a bad split
  is trivial if each commit is verbatim + green.

## Fidelity guardrails

- Verbatim moves first, deduplication second, and never both in one commit.
  If a split changes a hash, stop: the move was not verbatim.
- Deprecation is not deletion: aliases stay until the next major version with
  migration pointers. Deleting to "simplify" violates project policy #2.
- Do not coarsen, skip, or approximate anything for line-count aesthetics.

## Implementation notes (Nov 2026)

- Extracted boundary validation from `runner/dispatcher.ts` into `runner/tool-validation.ts` (also brings the dispatcher back under the file-length gate).
- Added `runner/limits.ts` as the single home for `MAX_ARGS_BYTES`, `MAX_TOOL_CALLS_PER_ROUND`, `DAYS_PER_CROP_YEAR`, and the season concurrency cap; dispatcher/orchestration consume it.
- Consolidated the scheduler-local `compareIds` onto `core/canonical.ts` `compareCodeUnits` (identical code-unit semantics, one definition).
- Placeholder gating (preservation-first): `ToolDefinition.placeholder` marks NOT_IMPLEMENTED tools; they stay registered/CLI-visible but are excluded from `exportToolSchemas`, the provider tool surface, and the prompt tool list (`providerVisibleTools`). `get_owner_status` was wired to the real `ownerStatusPayload` instead of fabricated zeros.
- Deferred with rationale: the large-file splits (verbatim moves need per-domain review; the file-size gate is green), full barrel deprecation (needs a major-version alias/removal window), and threading `RunLimits` through every subsystem (the named constants exist; env policy stays explicit).

## Risks / notes

- Large diffs with zero behavior change are hard to review: keep each split
  commit reviewable (< ~400 lines moved) and green.
- Barrel deprecation may surface downstream consumers relying on deep imports;
  the inventory test + CHANGELOG migration notes are the coordination tool.
