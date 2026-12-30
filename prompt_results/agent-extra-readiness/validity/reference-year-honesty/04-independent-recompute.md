# 04 — Independent recompute: derived from seed, and does it match?

## Source trace (`source-verified`)

- `scripts/reference-year-common.ts#computeReferenceAttempts` (`:33`) takes the horizon from `referenceYears()` (`:28`, returns `1`) and iterates `REFERENCE_SEEDS = ['1','2','3']` (`:11`).
- For each seed it calls `runScriptedFarmYears(seed, years, 'dispatcher', undefined, { allFields: true })`, then maps the returned `score` and state into `outcome`, `openingNavCents`, `terminalNavCents`, `profitCents`, `profitable`, `harvestedCropLots` and `finalHash`.
- Nothing is copied from the artifact or from an assertion: the numbers come from executing the public dispatcher (`src/farmbench/runner/scripted.ts:478` → `invokeTool`) and scoring the resulting state (`src/farmbench/engine/scoring.ts`).
- Live callers: `scripts/reference-year.ts:28` (generator) and `scripts/check-reference-year.ts:119` (full drift check). The partial path uses `boundedReferenceAttempts` (`scripts/check-reference-year.ts:54`), which duplicates the same loop (finding F5).
- `readReferenceArtifact` is used by the check to obtain the committed comparison side; the recomputed side never reads the artifact.

## Runtime probe (`probes/probe-recompute.seed1.ts`)

The probe independently re-ran `runScriptedFarmYears('1', 1, 'dispatcher', undefined, { allFields: true })` (1,460 ticks) and diffed the committed seed-1 attempt. Observed in `probes/probe-recompute.seed1.out`:

| Field (seed 1) | committed | recomputed | match |
|---|---|---|---|
| `outcome` | `completed` | `completed` | yes |
| `openingNavCents` | 35110638 | **22178500** | **no** |
| `terminalNavCents` | 12064668 | **9068938** | **no** |
| `profitCents` | -23045970 | **-13109562** | **no** |
| `profitable` | false | false | yes |
| `harvestedCropLots` | 0 | 0 | yes |
| `finalHash` | `362bcd64…` | `2ec0a165…` | **no** |

A bare `createRun({seed:'1'})` + `scoreFarmRun` also reports an opening NAV of `22,178,500`, confirming the recomputed figure rather than the committed one.

## Drift-check consequence (`probes/probe-drift-check.seed1.ts`)

Feeding the freshly recomputed seed-1 attempt into the verbatim attempt-comparison block of `scripts/check-reference-year.ts` yields:

```
exitCode: 1
Reference year drift detected:
  - finalHash drift for seed 1
  - openingNavCents drift for seed 1: 35110638 != 22178500
  - terminalNavCents drift for seed 1: 12064668 != 9068938
  - profitCents drift for seed 1: -23045970 != -13109562
```

The committed `docs/reference/scripted-year-baseline.json` is **stale relative to the current driver** (last committed 2026-11-30; engine/catalog changes continue through 2026-12-28). The recompute path itself is real and deterministic — it is the shipped artifact that fails it.

## Verdict

- **Recompute is genuine and independent**: yes (`source-verified`, `runtime-probed`).
- **Committed artifact matches a fresh seed-1 recompute**: **no** — NAV, profit and `finalHash` drift. `bun run reference:year` must be re-run and reviewed (`F0`).

## Findings

- **F0 (high):** the committed reference-year artifact fails its own drift check; `reference:check` is presumably red on this tree (seed 1 diverges on opening/terminal NAV, profit, and finalHash). Fix: regenerate with `bun run reference:year` after the reviewed physics/catalog changes and commit the new baseline, then rerun `bun run reference:check`.
- **F5 (low):** `boundedReferenceAttempts` duplicates the recompute loop instead of reusing `computeReferenceAttempts`.

