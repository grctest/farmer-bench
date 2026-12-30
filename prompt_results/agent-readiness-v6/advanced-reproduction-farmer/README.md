# Audit: The advanced-reproduction farmer

Static, source-first re-audit of the assisted-breeding technician persona for
`prompts/scenario-prompts/70-advanced-reproduction-farmer.md`, against the
current `src/farmbench` tree (2026-12-29). No `bun test`, no check chain, no
live model provider, and no dispatcher probe were run.

## Verdict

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
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Protocol booking | Partially functional | [stage-2-protocol-booking.md](stage-2-protocol-booking.md) |
| 3 Timed AI | Partially functional | [stage-3-timed-ai.md](stage-3-timed-ai.md) |
| 4 Embryo transfer | Partially functional | [stage-4-embryo-transfer.md](stage-4-embryo-transfer.md) |
| 5 Alerts | Partially functional | [stage-5-alerts.md](stage-5-alerts.md) |
| 6 Calving | Partially functional | [stage-6-calving.md](stage-6-calving.md) |
| 7 Profit | Not demonstrated (source arithmetic only) | [stage-7-profit.md](stage-7-profit.md) |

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

