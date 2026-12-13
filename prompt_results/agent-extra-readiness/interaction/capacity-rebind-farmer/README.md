# Capacity-rebind farmer - audit index

Prompt: `prompts/extra-prompts/interaction/03-capacity-rebind-farmer.md`
Project: FarmBench at `/workspace/farmer-bench`
Lens: buying machines or hiring crew actually rebinds dispatch slots.

Source-only audit. No app, dispatcher probe, model provider or test suite was run;
runtime-dependent claims are marked **not re-probed**.

## Verdict

**PASS on the central suspicion, with findings.** The feared defect - capacity
frozen from `DEFAULT_CAPACITY_RESOURCES` at session start - does not exist:
`capacityResourcesForState` recomputes crew, machines and trucks from live state
on every scheduler tick (`src/farmbench/engine/scheduler/index.ts:2219-2223`,
`:700-704`) and on every tool call (`src/farmbench/runner/dispatcher.ts:1460-1462`),
and `phaseCapacity` derives slots and hours from those resources
(`src/farmbench/engine/scheduler/capacity.ts:476-533`). Purchases are real state
mutations, so the next tick rebinds. Remaining issues are seam hygiene and
observability: the session snapshot is inert but looks authoritative, the default
resources are asymmetric, contractor crew days never reach dispatch slots, and a
new machine only counts after its delivery lead time.

Severity counts: 0 high, 2 medium, 4 low (see `findings-and-fixes.md`).

## Stage index

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | ready |
| 2 | Baseline capacity | [02-baseline-capacity.md](02-baseline-capacity.md) | ready |
| 3 | Phase capacity | [03-phase-capacity.md](03-phase-capacity.md) | ready |
| 4 | Capacity purchase | [04-capacity-purchase.md](04-capacity-purchase.md) | ready with caveats |
| 5 | Rebinding | [05-rebinding.md](05-rebinding.md) | ready |
| 6 | Default fallback | [06-default-fallback.md](06-default-fallback.md) | partial |
| 7 | Throughput check | [07-throughput-check.md](07-throughput-check.md) | not re-probed |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | partial / not re-probed |

Ranked findings: [findings-and-fixes.md](findings-and-fixes.md).
Verification record: [verification.md](verification.md).

## Design sources

- `lat.md/scheduler.md` (Capacity, Scheduling loop, Carry-over and resume)
- `lat.md/machinery-labor.md` (Contractor capacity)
- `lat.md/simulation.md` (Phase clock)
- `lat.md/state-model.md` (Active domains - only where capacity touches enterprises)

## Key source files

- `src/farmbench/engine/scheduler/capacity.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe.ts`
- `src/farmbench/tools/registry/labor.ts`, `src/farmbench/tools/registry/machinery.ts`,
  `src/farmbench/tools/registry/machinery/hire-contractor.ts`
- `src/farmbench/engine/contractor-capacity.ts`

## Fixed setup for any future runtime probe

`--seed 1`, forced ruleset `realism_v1`, canonical opening `standard`, 365 days
(1,460 ticks). Not executed in this audit.
