# Stage 1 — Orientation

Question: does the paddock readout expose parasite load, days grazed and days rested
before allocation?

Verdict: **Functional** for load and rest days; days-grazed is implicit (rest clock).

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Tool/schema | `PaddockCleanReadout` (`src/farmbench/engine/observe-views.ts:427-436`) | source-verified |
| Registration/availability | `graze: paddocks.map(paddockCleanReadout)` in the environmental derived readout (`observe-views.ts:749`) | source-verified |
| Handler | `paddockCleanReadout` (`observe-views.ts:661-687`) | source-verified |
| Engine mutation | none (read-only view) | source-verified |
| Scheduler/Night caller | `buildObservation` path (readout is assembled per observation) | source-verified |
| Persisted state/invariants | `PaddockState.parasiteLoad` 0..1 validated (`src/farmbench/engine/grazing.ts:206-227`, `src/farmbench/engine/housing.ts:406-411`) | source-verified |
| Observation/alert | `parasiteLoad`, `parasiteLoadFloor`, `daysToClean`, `restDays`, `restDaysRequired` | source-verified |
| Ledger/NAV | n/a (orientation) | — |
| Source symbol | `src/farmbench/engine/observe-views.ts#paddockCleanReadout` | source-verified |

## Per-stage trace

- Tool/schema: the readout returns load, floor (`PARASITE_CLEAN_FLOOR = 0.01`,
  `observe-views.ts:471`), projected `daysToClean`, current `restDays` and
  `restDaysRequired` (`PADDOCK_REST_DAYS_REQUIRED = 21`, `grazing.ts:81`).
- Registration: the readout is part of `EnvironmentalDerivedReadout.graze`
  (`observe-views.ts:454`) and is populated for every `state.paddocks` entry plus every
  field `coverGrazingPaddock` (`observe-views.ts:735-749`).
- Handler: pure projection; no caller-supplied load is trusted.
- Engine mutation: none.
- Night caller: observation is rebuilt from state; no separate settlement.
- Persisted state: load is bounded and validated; an out-of-range value throws.
- Observation: the agent can see the load and the geometric decay projection before
  allocating a herd.
- Ledger/NAV: not applicable.
- Evidence class: source-verified only (not runtime-probed).

## Notes / gaps

- "Days grazed" is not a separate counter; the paddock exposes `restDays` (reset to 0 on a
  graze, `grazing.ts:297`) so days-grazed is inferred, not shown. Low impact.
- The readout's `basis` says "geometric parasite decay at 0.95 per rest day" and names
  `manage_livestock action=drench` as the enabling tool (`observe-views.ts:684-685`). The
  drench does not reduce paddock load (see [stage-3](stage-3-decay.md) and
  [stage-4](stage-4-health-reach.md)), so the enabling-tool hint is misleading (finding
  F76-4).
