# Stage 8 - Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that
readiness drives correct chores, or is the mechanic cosmetic?

**Verdict: UNPROVEN / COSMETIC-ADJACENT.** The underlying care status settles real
health and welfare outcomes, but no committed probe or scripted year exercises
the readiness row as a decision input (M8, M7, H4).

## Design-doc expectations

- `lat.md/architecture.md` (Run lifecycle): a run is 365 days, four phases,
  1,460 ticks; scoring closes on settled state.
- `lat.md/tools.md` (Observations): readiness exists so "delegation and daily
  chores do not need hidden-state lookups".
- `lat.md/community-welfare.md#Animal care`: care feeds welfare scoring and
  livestock health.
- `lat.md/testing.md`: unit/integration/property/golden suites plus reference
  artifacts pin behaviour; reference artifacts are regenerated only after
  correctness fixes.

## Evidence

### What settles

- `careStatus(...).healthPenaltyPerDay` is applied on the Night herd tick
  (`src/farmbench/engine/livestock-tick.ts:573`) and feeds the welfare index
  (`src/farmbench/engine/livestock-welfare.ts:147,166`), which prices buyer
  premiums. Care is therefore settlement-adjacent, not purely decorative.

### What is not exercised

- The fixed-seed scripted year (`src/farmbench/runner/scripted-day-loop.ts`)
  feeds and waters via `manage_livestock` (34-56, 149-160) and never reads
  `observation.readiness`; its only `husbandry_task` call is deadstock disposal
  (546-551).
- The only committed readiness assertions are:
  `tests/unit/engine/p0-observation-pipeline.test.ts:66-77` (reserve reason
  strings present, `neglected` false) and
  `tests/unit/engine/enh-slice-12.test.ts:67-95` (herd-care due day one-based
  and rollover). Neither maps a reason to an accepted task, an enabling tool or
  a blocked-capability alternative.
- No golden or reference artifact records readiness; the economic anchor
  `docs/reference/scripted-year-baseline.json` is NAV-only (`lat.md/testing.md`).
- The committed tool order `docs/reference/tools.json` shows the named care
  tool at index 351 of 517, outside the 200-name text prompt slice
  (`src/farmbench/providers/prompt.ts:217`).

### Probe substitution

The prompt asks for a fixed-seed `--seed 1` probe. Under the operator
constraint (no tests or season simulations) the substitute is the static
caller chain:

`--seed` (`src/farmbench/cli/commands/run.ts:25`) -> `createRun` ->
`createSession` -> `invokeTool('get_observation')` -> `buildObservation` ->
`readiness.herdCare` (`observe.ts:4625-4635`) -> `husbandry_task` ->
`isCareTask` -> `VALIDATION_ERROR` for `pen_cleaning_due`/`inspection`/
`feed_reserve_empty`/`water_reserve_empty` (animal-care.ts:396-404).

That chain is reproducible without execution and shows the row's reason cannot
drive the named action.

## What works

- Care status has real consequences on the Night path, so the mechanic is not
  purely cosmetic once the agent manages to act.
- Determinism and bounded records are in place (`MAX_CARE_TASK_RECORDS`,
  phase idempotency).

## What is broken or missing

- No evidence that readiness drives correct chores; the only drivers bypass it.
- No mapping test, no alternative test, no crew/herd mirror test.
- Readiness can be truncated out of the prompt/tool result before the agent
  sees it (M7).
- The named tool is outside the text-prompt tool slice (H4).

## Fix

Add a scripted-year scenario that reads `readiness.herdCare` each phase and
performs the published chore through the published tool, asserting the reason
clears next round; add a unit test that every `careStatus` reason maps to at
least one `CARE_TASKS` entry and that the mapped task clears it. Regenerate the
reference artifact only after those pass. See
[findings-and-fixes.md](findings-and-fixes.md) M8.
