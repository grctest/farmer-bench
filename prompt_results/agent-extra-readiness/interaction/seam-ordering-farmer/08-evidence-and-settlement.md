# 08 — Evidence and settlement

**Stage:** does a fixed-seed 365-day year produce observable evidence that
producers precede consumers, or is the ordering cosmetic?

**Status:** Partial / fail — the committed seed-1 year artifact is stale against
the current config, harvests no crop lots, and carries no ordering telemetry; the
per-tick probes are the only direct evidence and they show the ordering is
active but inverted.

## What exists

`probes/probe-04-year-evidence.seed1.out` reads the committed artifacts:

- `docs/reference/scripted-year-baseline.json` (mtime 2026-11-30, schemaVersion
  2, `driver: "scripted_farm_year"`, `years: 1`). Seed 1 attempt:
  `outcome: "completed"`, `profitCents: -23045970`, `profitable: false`,
  `harvestedCropLots: 0`, `finalHash:
  362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`.
- `realism/baseline/2026-12-01/baseline.perf.json`: `fullYear.ticks: 1460`,
  `tickP95Ms: 6265`, `finalStateHash: a8713b8e…`, single-mode
  `{cellM:1, zonesEnabled:true, gridEnabled:true, livestockDetail:"individual"}`.
- Neither artifact records ordering, `trafficableSourceTick`, seam order or any
  per-field trafficability transition. `hasOrderingTelemetry: false` for the
  perf artifact; the only `trafficability` string in the reference artifact is a
  counterfactual lens name (`mud-trafficability-machine-wear-farmer`,
  `src/farmbench/runner/lifecycle-drivers-environmental.ts:1059`), which prices a
  NAV delta, not the seam.

## Staleness finding

The reference artifact says `ruleset: "standard"`; the current
`resolveRunConfig(catalog, {})` returns `rulesetId: "realism_v1"`
(`src/farmbench/engine/run-config.ts`; `probe-04` reports
`rulesetMatchesCurrent: false`). The artifact therefore predates the current
single-mode pinning and cannot be treated as current evidence for the seam.

## What the year evidence can and cannot say

- It can say the 1,460-tick year completes deterministically and is
  performance-bounded (`tickP95Ms` ~6.3 s), matching the observed ~3-5 s/tick in
  this environment.
- It cannot say whether producers precede consumers: no seam telemetry exists,
  and the seed-1 result harvests zero lots (`harvestedCropLots: 0`) with a
  large NAV loss — so the year is not exercising a productive harvest path.
- It is stale vs the current run config (`standard` vs `realism_v1`).

## What is missing for an AI agent

- No committed artifact exposes the ordering contract, the trafficability
  writer tick, or a producer/consumer assertion.
- A year-scale replay is impractical here (~1,460 ticks × ~3-5 s ≈ 1.5-2 h), so
  no live 365-day probe was run; this limitation is recorded in
  [verification.md](verification.md).

## Fix

- Regenerate `docs/reference/scripted-year-baseline.json` under `realism_v1`
  (and update `scripts/reference-year-common.ts` expectations accordingly), or
  record the config in a way the checker verifies.
- Add a small validity witness (a per-tick trace over a seeded slice, e.g. the
  first freeze/thaw of seed 1) to the reference evidence so ordering claims are
  backed by an artifact rather than leaving the seam untested at year scale.

