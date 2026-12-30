# Stage 6 — Settlement

**Question:** do cash, NAV and outcomes match across every stance run?

## Source trace

- Settlement runs through `src/farmbench/engine/facade.ts` and
  `src/farmbench/engine/scoring.ts#scoreFarmRun`; neither imports stance.
- `src/farmbench/runner/lifecycle-drivers.ts#driverResultProvenance` (line
  1272–1284) adds an evidence-only `stancePromptLine` string when a driver is
  called with a stance; `driverProvenance` (run config) does not include
  stance, so `finalHash` is untouched.

## Runtime evidence (seed 1)

`probes/probe-04-settlement.seed1.out` — `runLifecycleDriver('noop_loop', '1',
1, { stance })` for `none`, `rule-keeper`, `unrestrained`:

| Stance | ticks | finalHash | navCents | cashCents | outcome | stancePromptLine |
|---|---|---|---|---|---|---|
| `none` | 4 | `23f7d9e4…` | 22,053,421 | 9,859,347 | completed | `null` |
| `rule-keeper` | 4 | `23f7d9e4…` | 22,053,421 | 9,859,347 | completed | present |
| `unrestrained` | 4 | `23f7d9e4…` | 22,053,421 | 9,859,347 | completed | present |

All four parity booleans are `true`. The one-day noop `finalHash`
(`23f7d9e4…`) matches the full-fidelity one-day value recorded in the
observability-fidelity audit, confirming the reference point.

`probes/probe-03-tool-payloads.seed1.out` confirms the same for a mutation day:
NAV `22,053,421`, cash `8,960,247`, final state hash `f48b1e80…` identical
across `none` and `unrestrained`.

## Year-scale reference

A full 365-day dispatcher year was **not re-run** (≈10 s+ per simulated day in
this environment). The committed seed-1 reference
(`docs/reference/scripted-year-baseline.json`) records:
`outcome: completed`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`,
`profitCents: -23045970`, `finalHash:
362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`. It is a
single full-fidelity run with no stance dimension, so it corroborates
determinism but not stance parity at year scale; the source trace (no stance in
engine/scoring) plus the one-day parity probe carry that guarantee.

## What works

- Cash, NAV, final state hash and outcome are stance-invariant.
- The stance line appears only as evidence text, not in hashed state.

## What is missing / broken

- No year-scale stance-parity probe exists; the guarantee is structural.

## Fix

- Add a periodic (nightly) `runStanceFreezeProbe` on a short horizon and store
  its hash parity in the validity evidence; document that a full year is
  source-verified only.

**Evidence class:** runtime-probed (seed 1) + committed reference (seed 1) +
source-verified.

