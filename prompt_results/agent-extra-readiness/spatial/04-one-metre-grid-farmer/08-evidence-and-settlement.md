# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the 1 m grid guarantee holds?

## Probe results [runtime-probed]

- Geometry/addressing/allocation: `pure.ts` (1 m → 161,800 cells, 52 chunks, 18 layers × 400 floats on a 20×20 test field).
- Live tick: `state2.ts` (1 m cropped Night close wrote `gridQuality`, 52 chunks closed).
- Season: `bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, hash `26d5020f…` (standard ruleset, no grid).
- `realism_v1 --cellM 1` full year: SIGTERM after 300 s; **no completed 1 m season evidence**.

## Verdict

1 m geometry, allocation, deterministic addressing and tick wiring are live and probed. Degradation notices exist in state. The guarantee is not fully evidenced end-to-end because (a) no 1 m season completed within the budget (F1), (b) degradation is invisible in the grid status view (F2), and (c) the cap notice lacks structured fields (F3).

## Fix

Add a scripted `realism_v1 --cellM 5` season probe (bounded runtime) that asserts allocation, 1460 ticks, emitted LOD/cap notices and per-night `qDay`, and publish a 1 m micro-benchmark (one day, not a year) to document the performance envelope. Expose the degradation fields from stage 7 so the evidence is agent-visible.
