# Stage 7: Settlement ticket

Status: **Rate/units rejected; costs and lateness remain caller-supplied.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- Caller price aliases are echoed as ignored (`src/farmbench/tools/registry/finance.ts:2049-2051`); engine rate/units come from the listed offer (`:2062-2063`).
- Fuel/labour/wear/travel (`:2149-2165`) and `daysLate`/`completed` (`:2166-2170`) are accepted from the caller. Verdict: **partial** (F-01, F-02).
