# Stage 4: Phase caps

Status: **Per-phase and season caps enforced at settlement.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `phaseAncillaryCapCents` (`src/farmbench/engine/ancillary-income.ts:46-52`) and `cappedAncillaryIncomeCents` (`:72-80`) called at `src/farmbench/tools/registry/finance.ts:2136-2147`; season headroom from `seasonAncillaryRemainingCents` (`:2138-2139`).
- A capped job still posts the real cash movement and returns `OK` (`:2143-2147,2229-2307`) with the capped amount in data. Verdict: **works**.
