# Observation-surface farmer — audit report

Audit of FarmBench's agent-facing observation surface under one lens: **does
every actionable `Observation` slice appear on a seeded run, and does it name a
tool that can act on it?**

- Repo: `/workspace/farmer-bench`
- Prompt: `prompts/extra-prompts/observability/01-observation-surface-farmer.md`
- Date: 2026-12-18
- Seed of record: `--seed 1` (the `fixed` default in
  `src/farmbench/settings.ts#resolveSeed`); no run was executed.

## Constraints and evidence

The operator brief for this run forbids tests, benchmarks and season
simulations and requires a read-only codebase audit. Every finding therefore
cites a **file/symbol pair with its live-caller chain**; the prompt's alternate
form (a `--seed 1` dispatcher probe) was not used. Nothing outside this folder
was modified.

Reading scope: all non-test `lat.md` docs (excluding `plans/`, `deferred/`,
`tests/` and `.cache/`) plus the root `README.md`, as the prompt requires, then
the source modules those docs name.

## Deliverables

| File | Stage / content |
| --- | --- |
| [01-tool-exposure.md](01-tool-exposure.md) | Registration, dispatcher routing and callability of `get_observation` |
| [02-slice-inventory.md](02-slice-inventory.md) | All 79 top-level `Observation` fields mapped to sources and to `FarmState` groups |
| [03-readiness-visibility.md](03-readiness-visibility.md) | Herd-care and crew readiness: what reaches the observation and what is collapsed or missing |
| [04-pending-inputs-and-cash-flow.md](04-pending-inputs-and-cash-flow.md) | `pendingInputs`, `cashFlow`, their actionability |
| [05-domain-slices.md](05-domain-slices.md) | Active domains vs observation slices |
| [06-enabling-tools.md](06-enabling-tools.md) | Which actionable slices name a tool, and which leak or lack one |
| [07-caching.md](07-caching.md) | `cachedObservation`, cache keys, delta mode, prompt body cache |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Evidence on a seeded year, conditional-slice reachability, settlement relationship |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |

## Findings summary

**19 findings: 1 Critical, 2 High, 10 Medium, 6 Low.**

- **Critical** OBS-01: the `sales` decision slice is silently pruned by a
  900-character budget and capped at four id-ordered rows; the arithmetic
  guarantees `saleableLots` is deleted on the seeded opening.
- **High** OBS-02: herd-care readiness collapses all due reasons into one
  minimum due day, publishes only `beddingAgeDays`, conflates overdue with
  due-today and uses reason tokens `husbandry_task` does not accept.
- **High** OBS-03: `pendingInputs` drops the scheduled order id and names no
  tool, so `cancel_input_order` cannot be targeted from the observation.
- **Medium**: cash flow without a tool or item ids (OBS-04), NAV basis dropped
  (OBS-05), incomplete cache key (OBS-06), hidden `mode`/provenance args
  (OBS-07), partial delta mode (OBS-08), missing crew availability (OBS-09),
  wrong-path critical preview (OBS-10), silent storage caps (OBS-11), legacy
  alias in storage (OBS-12), no committed slice-coverage evidence (OBS-19).
- **Low**: interface drift (OBS-13), partial domain inventory (OBS-14),
  prompt-body cache key (OBS-15), `rounds` never on the tool path (OBS-16),
  phase-locked herd-care hint (OBS-17), overloaded `runwayDays: null`
  (OBS-18).

## Headline conclusions

1. **The observe tool is genuinely exposed and routed.** `get_observation` is
   registered at order 0, phase `'*'`, ungated, provider-visible and dispatched
   through `invokeToolCore` with the run seed and system list. It is also used
   by the scripted human-baseline curriculum and the delegated-worker path.
2. **Readiness values do reach the agent**, but herd-care timing is collapsed
   and crew availability is hidden; the full herd care readout exists only in
   `get_herd_status`.
3. **Pending inputs and cash flow are visible but not actionable.** The former
   has no id, the latter no tool or item identity.
4. **Every active domain has a slice**, but `domains`/`capabilities` are a
   narrow tool-prerequisite inventory, not an enterprise inventory.
5. **Caching is identity-safe but not fully keyed.** The state-object WeakMap
   is sound; the transcript sub-key and the prompt body key are incomplete.
6. **No committed artifact proves slice coverage on a seeded year.** The
   reference year is NAV/hash-only and never calls `get_observation`.

## Severity legend

| Severity | Meaning |
| --- | --- |
| Critical | A core slice is silently absent or wrong on every seeded run |
| High | An actionable slice is materially incomplete or unactionable |
| Medium | Correct in the common case but loses information, mislabels itself or dead-ends on a documented path |
| Low | Contract drift, doc/caller mismatch or a narrow edge case |
