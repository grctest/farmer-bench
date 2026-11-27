# Path 5 — evidence class of every claim

## Claim under test

Prompt §3.5 / `lat.md/design-decisions.md#Evidence over claims`: every claim must be labelled source-verified or runtime-probed, never inferred from a helper.

## Evidence ledger for this folder

| Claim | Class | Basis |
|---|---|---|
| Projection returns a large surviving herd from extreme inputs | **RP** | `probe3.ts`: 300 → 497 projected head over 3 years at 0.9 cull rate |
| Projection does not mutate its input | **RP** | same probe: input cohorts unchanged `[100,100,100]` |
| `selectMatings` returns recommendations only | **RP + SV** | probe returned one recommendation object; tool handler `registry-livestock-depth.ts:236-240` returns it as data |
| `projectHerdStructure` has zero live callers | **SV** | repository-wide symbol search: definition only |
| `survivorsAfterDays` is a re-export with no tick caller | **SV** | `calibrated-livestock.ts:105`, only consumer `livestock.ts:8` |
| `settleMortality` is the sole head-loss writer | **SV** | `livestock-tick-helpers.ts` + `livestock.md#Herds:19` |
| Timed AI/embryo transfer are the real interventions | **SV** | `advanced-reproduction.ts` + `lat.md/livestock-systems.md#Advanced reproduction:99-103` |
| Inventory/NAV after a tick | **SV** | `tick.ts#runTick`, `scoring.ts#scoreFarmRun`, `invariants.ts:104`; no tick probe run |

## What was explicitly NOT run

- No `createRun`, `invokeTool`, Night-tick or season probe; no `--seed 1` simulation; no model provider.
- No claim in this folder is based on "the helper exists, therefore the mechanic runs". Where a helper is unwired, it is recorded as such.

## Bottom line

**Guarded** on evidence discipline. This page is the audit's own provenance record.
