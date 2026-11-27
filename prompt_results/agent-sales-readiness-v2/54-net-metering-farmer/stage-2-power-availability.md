# Stage 2: Power availability

Status: **`powerAvailable` gates automation, security, herd work, scoring and export.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `src/farmbench/engine/power-system.ts:155-164` allows only live grid or fuelled adequately sized auto-transfer generator.
- Live gates: `src/farmbench/engine/automation.ts:445,545,599`; `src/farmbench/engine/farm-security.ts:414,443,490,498`; `src/farmbench/engine/herd-work.ts:420,446`; `src/farmbench/engine/scoring.ts:913`; export `power-system.ts:490`. Verdict: **works**.
