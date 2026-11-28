# Calibration-waiver probe log (2026-11-28)

Re-run against current source with bun 1.4.5. Replaces stale artifacts from the previous audit.

- `bun run calibration:report -- --report-only` → status `blocked`, gate `{ok:false, blockerCount:560}`, bands `{total:91, pass:82, documented:7, incompatible:0, missing:2}`, `acceptanceGate:{ok:false,status:"blocked"}`, accepted 5, rejected `["waterlogging-onset","revenue-guardrail-maximum"]`.
- custom bun harness `/tmp/opencode/probe-022-validity.ts` → waiver `{goodFound:true, expired:true, outOfRange:true, wrongSourceVersion:true}`, `bandGate:{total:91, missing:91, gate:"blocked"}` for the no-observation variant.
- `bun run farmbench smoke --seed 1` → `m0_noop_clock_smoke`, 4 phase ticks, stateHash `e4f7b0d0…58e8a56`.

Evidence labels: `[runtime-probed]` for all three commands; `[source-verified]` for the cited symbol chains in the stage docs.
