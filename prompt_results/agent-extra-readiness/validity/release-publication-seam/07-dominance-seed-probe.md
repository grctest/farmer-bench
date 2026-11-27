# Stage 7 — Dominance-seed probe

The V7 gate itself is correct: it rejects a 2-seed dominance sweep and accepts a 4-seed sweep. The defect is that the season evidence collector generates and accepts the 2-seed form.

## Contract

- `src/farmbench/validity/gates.ts#evaluateDominance:420-430`:
  `pass = strategies >= 4 && seeds >= 4 && !obviousRiskFreeDominant`.
  Its comment at `:417-419` says "matching the collector default" — but the collector default is 2, not 4.
- `src/farmbench/validity/exploits.ts#collectDominanceEvidence:826` defaults to `seeds = 4` and returns `{strategies, seeds, obviousRiskFreeDominant}` (`:872-877`). So the *gate-facing* collector is correct.
- `src/farmbench/season/reports.ts#collectSeasonEvidence:275` overrides that default to `dominanceSeeds = 2` and passes it to `collectDominanceEvidence(dominanceSeeds)` at `:279`.

## Probes (real, seed 1 session for P3)

Probe `P3` (dispatcher session with `seed:'1'`):
- `collectDominanceEvidence()` → `{"strategies":23,"seeds":4,"obviousRiskFreeDominant":false}`
- `collectDominanceEvidence(2)` → `{"strategies":23,"seeds":2,"obviousRiskFreeDominant":false}`
- `validityReleaseReport({...all gates passing, v7: seeds=2})` → `publishable:false`; V7 evidence `strategies=23; seeds=2; obviousRiskFreeDominant=false`, `pass:false`.
- Same with `v7: seeds=4` → `publishable:true`; V7 `pass:true`.

Probe `P4`: `collectSeasonEvidence()` (no arguments) → `dominance: {"strategies":23,"seeds":2,"obviousRiskFreeDominant":false}` — the thin form by default.

Probe `G1` (CLI positive control): `bun run validity:gates -- <evidence.json>` with V1–V6, V8, V9 passing and V7 thin → stdout `publishable:false`, V7 `pass:false`, process exit **1**.

Probe `S1`: `validity:gates --self-check` dominance is `{"strategies":23,"seeds":4,...}` and V7 passes (because self-check calls `collectDominanceEvidence()` with no argument at `scripts/validity-gates.ts:169`), yet the overall release is not publishable because V1–V5/V8 have no evidence — and the command still exits 0.

## Works

- V7 is live, deterministic, and fails closed on insufficient seeds when invoked through the gate evaluator or `validity:gates` CLI (`G1`, `P3`).
- The dominance collector's own default (4) satisfies V7.

## Broken / missing

- The season-report evidence path deliberately passes 2 (`reports.ts:275,279`), producing evidence V7 would reject — but that path computes its own `pass` that ignores seed count (`reports.ts:284-287`), so thin evidence is indistinguishable from sufficient evidence there.
- A caller cannot satisfy V7 "by default" on the season path: an explicit `dominanceSeeds >= 4` override is required, and no caller supplies one (the function has no callers at all).

## Fix

Set `dominanceSeeds = 4` in `collectSeasonEvidence` (or remove the parameter and always use the gate-compatible collector), delete the hand-rolled `pass`, and have the collector return `ValidityReleaseReport.publishable`. Add a seed-1 regression test: `collectSeasonEvidence()` must report `dominance.seeds >= 4` and must return `publishable:false` when any gate is missing.
