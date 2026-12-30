# 08 — Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that the registers gate constants, or are they advisory?

## Seed-1 365-day run

A completed seed-1 scripted farm year was run through the dispatcher (`bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`):

- `ticks`: 1460 (365 days × 4 phases)
- `completedYears`: 1
- `cropYears`: `['corn_early']`
- `outcome`: `completed`
- `profitCents`: `-13109562`
- `navCents`: `9068938`
- `finalHash`: `2ec0a165899958757545e536b45c083de542fd4480fc8d599d531d7443bcfe7d`

Raw output: `probes/season-scripted-seed1.json` (and `.err`).

## What a season shows about registers

- **The registers are load-time and publication-time gates, not per-tick gates.** In `probe-06-season-evidence.seed1`, the `catalogProvenanceHash` and counts were identical before and after phases (`7b4dd9…`, 0 untagged), and `get_validity_status` reported the same counts. No tick ever re-reads the register to reject a constant.
- **The visible evidence is aggregate.** An agent playing the season sees `evidenceStatusSummary` and `catalogProvenance.counts`, but not the per-constant tags or the provenance hash (see [01-orientation.md](01-orientation.md)).
- **The register is not merely advisory.** `src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice` and `src/farmbench/engine/perennial-blocks.ts#fastBearingProvisionalHaircutPct` read register rows during settlement, and `evaluatePublicationGate` enforces the provenance gate.
- **Settlement itself is deterministic and positive-margin-capable.** The scripted year completed with a balanced ledger and terminal NAV; profitability is not the audit's target, but the run proves the 365-day loop does not dead-end on provenance.

## What is broken or missing

1. **Full-year cost is high.** A four-phase dispatcher sample took ~23.3 s (first-day overhead); a 20-phase sample took ~41.8 s (~2.1 s/phase), implying ~51 minutes for a full 1460-tick year; the actual scripted year took ~52 minutes. That is a real wall-clock obstacle for a 365-day agent loop under a normal budget, independent of provenance (finding F5).
2. **No per-day provenance evidence is emitted.** If a run used an untagged constant that slipped through the manual inventory, the season itself would not flag it; only the publication gate would, and only if the constant was in the inventory.
3. The season report carries `catalogProvenance` (`hashCatalogProvenance()`) and re-checks it on write (`src/farmbench/season/reports.ts#writeSeasonReport`), but the per-attempt manifests/result records do not carry the provenance hash, so a reader of an individual result cannot verify the register binding (finding F2).

## Fix

- Record `catalogProvenanceHash` in `ResultProvenance` / `AttemptManifest` so every attempt carries both the bundle and register digests.
- Add the provisional-gap/untagged surface to `get_validity_status` so an agent can act on it during the season, not only at publication.
- Address the per-tick cost (e.g. session/phase overhead) if full-year agent runs are expected within typical tool budgets; otherwise document the required compute envelope.

## Evidence

- `probes/season-scripted-seed1.json` (completed seed-1 365-day scripted year).
- `probes/probe-06-season-evidence.seed1.ts` / `.out`.
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`.
- `src/farmbench/season/reports.ts#writeSeasonReport`.
