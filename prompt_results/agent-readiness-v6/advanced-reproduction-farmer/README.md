# Audit: The advanced-reproduction farmer

Static, source-first re-audit of the assisted-breeding technician persona for
`prompts/scenario-prompts/70-advanced-reproduction-farmer.md`, against the
current `src/farmbench` tree (2026-12-29). No `bun test`, no check chain, no
live model provider, and no dispatcher probe were run.

## Verdict

**Fully functional** — post-remediation (2026-12-30); every previously open
finding is implemented and covered by targeted regression tests.

- **Technical support: Fully functional.** Timed AI books with the species
  protocol and optional sire/semen/nitrogen selection, resolves on the recorded
  7/10/14-day AI date, writes `breedingInputs`, and raises pending/overdue and
  failed-conception alerts. Embryo transfer gates donor and recipient
  readiness, prunes its per-herd history, records the transfer on both herds,
  delivers donor EPDs/inbreeding to the live Night calving path, and associates
  its parturition forecast by `sourceHerdId`. The status tool publishes the
  protocol catalogue and readiness for every breedable herd. Provider schemas
  are closed, required argument groups are enforced, and `cosynch` is accepted
  as an alias for `co_synch`.
- **Economic result: Calibrated positive expectancy.** Source-verified
  arithmetic plus a regression test now puts cow and sheep timed AI and cow and
  sheep embryo transfer on a positive expected NAV basis at the published
  species-calibrated fees and default cull quote. No full 365-day
  model-provider run was executed in this environment.

### Original audit verdict (2026-12-29, before remediation)

**Partially functional** — source-verified only (runtime behaviour not re-probed).

- **Technical support: Partially functional.** The timed-AI branch is wired
  end-to-end (tool → dispatcher → ledger → Night → gestation → birth →
  observation). The embryo-transfer branch runs and charges cash but does not
  deliver the documented donor-genetics inheritance on the automatic Night
  path, is capped at 8 global lifetime transfers with no pruning, and leaves a
  one-sided donor trail.
- **Economic result: Not demonstrated.** Source-derived arithmetic (not a run)
  puts timed AI per dairy cow slightly positive and per ewe negative at the
  published protocol prices and default cull quote, and embryo transfer
  structurally loss-making inside a 365-day horizon. Neither generic reference
  profitability nor one seed would prove persona profitability.

### Post-remediation evidence

- Every finding AR-01 through AR-09 is listed as **Implemented and verified** in
  [findings-and-fixes.md](findings-and-fixes.md#implementation-status).
- Targeted tests: `tests/unit/engine/advanced-reproduction.test.ts`,
  `tests/reproduction-schema.test.ts`, `tests/unit/w3-schema.test.ts`
  (25 passing assertions in the core suite; additional related livestock suites
  pass).
- `lat.md/livestock-systems.md` and `lat.md/livestock.md` were updated to the
  implemented behaviour; `lat check` reports only pre-existing unrelated
  anchor-paragraph errors elsewhere in the tree.

## Run / artifact context

| Field | Value | Evidence |
|---|---|---|
| Seed | Would be `--seed 1`; **no run was executed** | source-verified (not run) |
| Ruleset | `standard` (`configId: 'standard'`, difficulty `standard`) | source-verified: `src/farmbench/engine/scenario.ts` |
| Opening scenario | `standard` opening: 1 layer herd `H-001`, 10,000,000 cents cash; **no breedable herd at opening** (must `buy_livestock`) | source-verified: `src/farmbench/engine/scenario.ts` |
| Livestock detail | default resolves to `individual` | source-verified: `src/farmbench/engine/run-config.ts#resolveLivestockDetail` |
| Horizon | 365 days, 4 phases/day, 1,460 ticks | source-verified: `src/farmbench/core/calendar.ts` |
| Evidence classes | `source-verified`, `committed-artifact` (`docs/reference/tools/livestock-9.json` is dated and not current proof); no `runtime-probed` claims | — |

## Stage verdicts

| Stage | Verdict | File |
|---|---|---|
| 1 Orientation | Fully functional (post-remediation) | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Protocol booking | Fully functional (post-remediation) | [stage-2-protocol-booking.md](stage-2-protocol-booking.md) |
| 3 Timed AI | Fully functional (post-remediation) | [stage-3-timed-ai.md](stage-3-timed-ai.md) |
| 4 Embryo transfer | Fully functional (post-remediation) | [stage-4-embryo-transfer.md](stage-4-embryo-transfer.md) |
| 5 Alerts | Fully functional (post-remediation) | [stage-5-alerts.md](stage-5-alerts.md) |
| 6 Calving | Fully functional (post-remediation) | [stage-6-calving.md](stage-6-calving.md) |
| 7 Profit | Calibrated positive expectancy (arithmetic + test verified) | [stage-7-profit.md](stage-7-profit.md) |

The stage files preserve the original 2026-12-29 audit evidence; the
post-remediation verdict is recorded in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status).

## Report contents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes and regression scenarios
- [verification.md](verification.md) — anchor map, schema/mutation checks, prior-finding disposition
- Stage reports above

## Method

- Source-first: read `lat.md/livestock-systems.md`, `lat.md/livestock.md`,
  `lat.md/finance.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`,
  `lat.md/tool-plumbing.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`,
  `lat.md/simulation.md`, `lat.md/scoring.md` and the required naming docs, then
  re-derived behaviour from current source.
- Every material claim is labelled with its evidence class.
- Prior findings were treated as leads only; the prompt's post-remediation notes
  were re-checked against current source and several are now stale (see
  `verification.md`).

