# Stage 2 — Reference run: generating the artifact from committed seeds

## Design intent

`bun run reference:year` → `scripts/reference-year.ts` is the only publisher of `docs/reference/scripted-year-baseline.json`. It calls `computeReferenceAttempts()` and writes an artifact with `kind`, `schemaVersion`, `driver`, `ruleset`, `days`, `allFields`, `years`, `seeds`, `attempts` (`scripts/reference-year.ts:10-25`). `README.md` describes it as regeneration after a reviewed physics change; `lat.md/validity-evidence.md#Baselines` frames it as reproducibility evidence.

## Live caller chain

`package.json:31` (`reference:year`) → `scripts/reference-year.ts:10` → `scripts/reference-year-common.ts#computeReferenceAttempts` (line 22) → `src/farmbench/runner/scripted.ts#runScriptedFarmYears` → dispatcher execution path → `src/farmbench/engine/scoring.ts#scoreFarmRun`. `reference-year.ts` is the only caller of `computeReferenceAttempts` besides `check-reference-year.ts:8`.

## `--seed 1` probe

```
$ bun scripts/reference-year.ts
wrote .../docs/reference/scripted-year-baseline.json (0/3 profitable, 1 fields)
EXIT=0
before md5 ac4a0e533101a923d7e08e5085d6aa57
after  md5 ac4a0e533101a923d7e08e5085d6aa57
```

The regenerated artifact is byte-identical to the committed one. The CLI probe `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` (EXIT=0) reported `harvestedCropLots: 1`, `soldCropLots: 1`, `rejectedCropLots: 0`, `cropSaleRevenueCents: 439926`, terminal holding NAV `20951406` — the same terminal NAV pinned for seed 1.

## What works

- The reference run is a real 365-day dispatcher season from committed seeds; it is deterministic and reproduces the committed artifact byte-for-byte.
- The driver dries and delivers grain before sale, so lot counts and crop revenue are settled rather than zero.

## What is broken or missing

- `scripts/reference-year.ts:24-25` uses `mkdirSync` + plain `writeFileSync`; there is no atomic write, no `--check` mode, and no enforced review trailer, so regeneration can silently overwrite committed evidence. Validation is by human review only (`scripts/check-reference-year.ts:66` prints "Regenerate … and review the change").
- The success log prints `${expected.years} fields` (`check-reference-year.ts:71` and `reference-year.ts:27` print `0/3 profitable, 1 fields`). `years` is `1` from `referenceYears()`; `allFields: true` rotates across all starting fields, so "1 fields" is misleading.

## How to fix

- Write through `src/farmbench/persistence/atomic-write.ts#writeFileAtomic` and add a `reference-year:update` gate analogous to `scripts/check-golden-updates.ts` (require a commit trailer and a changelog comparability note).
- Change the log to "1 year, 3 seeds, allFields=true"; print the number of fields from the result, not `years`.
