# Stage 5: Late liability

Status: **Liability posts to losses, but lateness is caller-asserted.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `customWorkLateLiabilityCents` (`src/farmbench/engine/ancillary-income.ts:155-169`) called at `src/farmbench/tools/registry/finance.ts:2196`; posted to `losses` (`:2292-2300`).
- Defect: `daysLate` and `completed` come from the caller (`:2166-2170`), so a late job can be reported on time; by contrast `src/farmbench/engine/custom-job-market.ts:418` derives liability from state. Verdict: **partial** (F-01).
