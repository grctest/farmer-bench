# Verification and evidence trail

## Scope of this run

Source-only audit. Per `prompt_results/_rerun/RULES.md` this batch does **not**
run the app, dispatcher probes, a live model provider, the test suite or the
full check chain, and does not modify source, tests, catalogs, configuration or
`lat.md/`. No runtime claim in the audit documents is presented as observed;
runtime behaviour is marked **not re-probed**.

## Docs read

Non-test knowledge graph only: `README.md`; `lat.md/tools.md`,
`lat.md/runner-internals.md`, `lat.md/state-model.md`,
`lat.md/community-welfare.md`, `lat.md/core-primitives.md`,
`lat.md/design-decisions.md`, `lat.md/providers.md`, `lat.md/finance.md` (as
needed per prompt). `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and
`deferred/` were not read.

## Source evidence

Read (not exhaustive): `src/farmbench/engine/observe.ts`,
`engine/observe-views.ts`, `engine/active-domains.ts`, `engine/care.ts`,
`engine/profit-opportunities.ts`, `engine/weather.ts`,
`engine/finance/obligations-night.ts`, `engine/state/types.ts`,
`engine/state/finance-state.ts`, `engine/state/invariants-extra.ts`,
`engine/enabling-tool-integrity.ts`, `runner/dispatcher.ts`,
`runner/dispatcher-transcript.ts`, `runner/observability.ts`,
`providers/prompt.ts`, `tools/registry.ts`, `tools/registry/observe.ts`,
`tools/registry/clock.ts`, `tools/registry/animal-care.ts`,
`tools/livestock/registry-livestock.ts`, `engine/realism/zone-observation.ts`,
`runner/phase-advance.ts`, `runner/phase-controller.ts`,
`core/calendar.ts`, `core/ids.ts`, `engine/state/invariants-notice-dedup.ts`.

Searches performed with `grep`/`rg` only; no source file was edited. The only
writes are the markdown files in this folder and the `DONE` line appended to
`prompt_results/_rerun/completed.log`.

## Runtime limitations

- No `--seed 1` dispatcher probe was run (batch rule), so "does the slice
  actually appear in a live 365-day run" is answered only by source tracing.
- No test file was executed. Test files were only searched and, where cited,
  read for the source-level assertion they contain.
- No Input/output error (EIO) was encountered on the workspace mount during
  this audit.
