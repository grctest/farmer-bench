# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that baselines were recomputed, or is supplied evidence authoritative?

## Intended contract (docs)

`lat.md/validity-evidence.md#Automated evidence assembly:43-47` says evidence is assembled from artifacts and marked complete only when every section is present. `lat.md/design-decisions#Evidence over claims:37-41` requires collected artifacts. `lat.md/persistence-formats#Archives and bundles:25-29` requires hashed, portable artifacts. `lat.md/runner-scripts#Scripted farm driver:7-11` points at the committed reference JSON.

## What works

- A `--seed 1` year is genuinely observable: no-op run → 1460 steps, hash `9ff92b120…`, nav `19358948`; scripted run → 1460 ticks, hash `727668992c…`, nav `21624454`, profit `490454`, one harvested and one sold crop lot, 364 egg lots. These match `docs/reference/scripted-year-baseline.json:15-24`.
- `bun run reference:check` recomputes all three committed seeds from `runScriptedFarmYears` and passed (exit 0, `Reference year verified (3 seeds, 1 fields).`). It compares `finalHash`, `profitable`, `outcome`, `openingNavCents`, `terminalNavCents`, `profitCents`, and `harvestedCropLots` (`scripts/check-reference-year.ts:50-71`) — more than hash and profitability boolean, as `lat.md/validity-evidence.md#Baselines:11` claims.
- The strict gate's mismatch strings themselves are evidence: they carry both supplied and recomputed nav/hash values, so a human reading stdout can reconstruct the discrepancy.

## What is broken or missing for an AI agent

- **Recompute evidence is not persisted.** `scripts/validity-gates.ts:303-306` writes only `evidence` to `--out`. Probe: `evidence-out.json` has keys `[v6,v7,v9]`, `hasBaselineGate: false`, `hasReport: false`. The only record of a baseline recompute is one line of stdout; there is no run directory, measured-value file, or artifact hash for downstream verification.
- **Two disconnected baseline mechanisms.** `docs/reference/scripted-year-baseline.json` uses `attempts` with `terminalNavCents` and no heuristic map; `parseBaselineGateInput` requires `baselines` with `navCents` plus `survivalistNavBySeed` (probe error: `baseline evidence must contain a baselines array`). `check-reference-year.ts` uses `runScriptedFarmYears(...,{allFields:true})`; the strict gate uses `runLifecycleDriver('null'|'cash_out', seed, 365)` with default options. The committed,settled reference and the release gate never see each other's numbers.
- **Settlement is not tied to the gate.** `scripts/release.ts#writeReleaseJson:100-131` writes version/revision/lock hash/checks only; there is no baseline recompute field, no reference hash, and no publish command that withholds an artifact. A 365-day season settles real cash and inventory (`scripted run` output) but does not produce a baseline-verification artifact.
- **Documentation drift on the profitability floor.** `lat.md/validity-evidence.md#Baselines:11` says the reference "does not yet enforce a profitability floor" and is "unprofitable on all three seeds"; the artifact records `profitable: true` with profits `490454 / 1650877 / 2032827`, and `scripts/check-reference-year.ts:8,30-39` enforces floor `1` and `profitable`. `reference:check` passing confirms code and artifact agree with each other, not with the doc.
- **The agent cannot see this at the table.** The dispatcher observation has no baseline/validity keys (Stage 1), so an agent finishing a profitable seed-1 year has no in-tool signal that a baseline was or was not recomputed.

## Fix

1. Write the complete collection output (`evidence`, `report`, `baselineGate`, committed seed manifest, measured nav/hash per driver, catalog hash, engine version) to `--out`, and archive it with a content hash.
2. Add a `baseline:emit` producer that maps `computeReferenceAttempts()` into the gate schema (or a `--reference` flag on `validity-gates` that recomputes the committed artifact inside the strict gate), unifying the two mechanisms.
3. Gate `writeReleaseJson` on a fresh `baselineGate.pass === true` and embed the artifact hash in `dist/release.json`.
4. Correct `lat.md/validity-evidence.md#Baselines` to match the enforced profitability floor and the current profitable reference.

## Evidence citations

`scripts/validity-gates.ts:294-306`; `scripts/check-reference-year.ts:8,29-71`; `scripts/reference-year-common.ts:7,21-59`; `docs/reference/scripted-year-baseline.json:15-44`; `lat.md/validity-evidence.md#Baselines:7-11`, `#Automated evidence assembly:43-47`; `lat.md/design-decisions#Evidence over claims:37-41`; `lat.md/persistence-formats#Archives and bundles:25-29`; `scripts/release.ts#writeReleaseJson:100-131`; `--seed 1` probes `reference:check`, `cli-out-probe`, `noop-run.log`, `scripted-run.log`.
