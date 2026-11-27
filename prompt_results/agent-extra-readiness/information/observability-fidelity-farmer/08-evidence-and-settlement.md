# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that fidelity is view-only?

## What works

- `observabilityReportKey` (`src/farmbench/runner/observability.ts:275`) produces `level:seed`, hashed into `reportKey` at line 194 and published in the observation's `observability` metadata, so results can be grouped by fidelity without exposing the raw seed. **[source-verified]**
- `settings.loadSettings`/`resolveRunSettings` (`src/farmbench/settings.ts:171,317`) validate and resolve observability levels, so a run is reproducible. **[source-verified]**

## What is broken / missing

- No shipped deterministic driver runs one seed at four fidelity levels, and `bun` is unavailable here, so no observed evidence artifact is available. **[environment-verified]**
- The only fidelity-dependent values observable in artifacts are view fields; canonical hashes are identical by construction but not published side-by-side. **[source-verified]**

## Fix

Add `fidelityParity` evidence: for one seed and one scripted action sequence, record `{level, canonicalStateHash, navCents, cashCents}` per level and require all canonical fields equal.
