# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the per-cell guarantee holds?

## Probe [runtime-probed]

`bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, hash `26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`. `bun run farmbench smoke --seed 1` advanced four phases. A realism 1 m CLI season was attempted but did not finish within the 300 s audit budget (SIGTERM), so no 365-day realism evidence is claimed here.

Focused probes supply the mechanic-level evidence: `pure.ts` (threshold parity, mean dilution, rate capping) and `state2.ts` (Night close writes `gridQuality`, factor returns 1 for an unbuned crop).

## Verdict

- **Observable today:** threshold values via source/probe; grid tick writes and checksum via get_grid_status; scalar quality parity via unit probe.
- **Not observable via a seeded season:** no tool exposes per-cell burn, worked-mask-weighted qDay, or the quality debit in the run summary; the no-op driver performs no applications, and a 1 m realism season was not completed in this audit.

The per-cell burn threshold guarantee is therefore partially live: the curve is correct and settles into quality, but the tool-driven application bridge and worked-mask weighting are missing (F1/F2), and the agent-facing evidence is absent.

## Fix

Add a scripted seeded driver that (a) runs under `realism_v1 --cellM 5` to keep runtime bounded, (b) completes a half-field over-rate fertilize work order, (c) reads `get_grid_status` with the new quality fields, and (d) asserts cell burn, zone mean and NAV delta in the result. Publish the seed/year/tool arguments with the score so the evidence is reproducible.
