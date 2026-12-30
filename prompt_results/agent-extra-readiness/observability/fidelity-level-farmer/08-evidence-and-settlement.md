# 08 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that perturbation is view-only, or is the mechanic cosmetic?

## Verdict

**Limited — view-only property is evidenced on short fixed-seed probes and in source; no committed 365-day fidelity-parity evidence exists.** The committed seed-1 reference year is deterministic but runs one configuration only. Full 365-day live runs were not re-executed in this environment.

## Source and artifact check (`source-verified`)

- `lat.md/providers.md#Fidelity and perturbation` states observability and perturbation change what the model sees, never canonical state.
- `src/farmbench/runner/observability.ts#applyObservability` and `#applyAgentObservability` are pure functions; no state write exists in the module.
- `src/farmbench/runner/run-provenance.ts` persists `observabilityLevel` in `runConfig`; `src/farmbench/persistence/run-manifest.ts` writes it; `src/farmbench/runner/results.ts`/`rankability.ts` board by `observability`. So the run mode is recorded even though `observability.reportKey` at the observation level is not consumed (F-06).
- Committed reference artifact `docs/reference/scripted-year-baseline.json` (driver `scripted_farm_year`, ruleset `standard`, `allFields: true`, 1 year, seeds 1–3):
  - seed 1: `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`, `harvestedCropLots: 0`, `finalHash: 362bcd64…5df8c8b`.
  - The artifact records only the default (full) run and contains no fidelity comparison or `reportKey` column.

## Runtime evidence (`runtime-probed`, seed 1)

- **Settlement parity:** identical `stateHash`, `navCents`, `cashCents` and clock after `buy_sensor` + 8 phases under all four fidelity levels (see [07-action-and-settlement.md](07-action-and-settlement.md)).
- **View divergence:** each non-full level produces the expected view-only change (`noisy` values changed; `delayed` transcript/postings/events cleared and today's notices withheld; `missing` lists shortened) while `stateHash` stayed constant.
- **Mutation check:** the `stateHash` read from `get_observation` is identical before and after fidelity-projected reads.

## What is cosmetic / unproven

- **F-06 (Medium):** `observability.reportKey` is not read by any result, ranking or manifest code; the documented grouping key is effectively cosmetic. Grouping currently happens through `runConfig.observabilityLevel`.
- **Year-scale fidelity evidence absent:** no artifact compares seed-1 `finalHash` across the four levels. The committed reference year also does not demonstrate a profitable scripted year (`harvestedCropLots: 0`, negative profit), so it cannot be used as evidence of a healthy end-to-end farming loop either.
- **Missing level not reachable via scenario library:** the committed scenario path cannot produce `missing` parity evidence (F-07).

## Recommended evidence artifact

Add a reference parity runner (e.g. seeded no-op or scripted `--seed 1`, all four levels, compare `stateHash`, `navCents` and clock at day 1 and day 365) and commit its output under `docs/reference/`. Because a 4-level 365-day run is expensive (observed ~1.7 s/phase in this container), the runner should either accept a `--horizon` / checkpoint schedule or compare only the no-op driver, and must seal the artifact like `scripted-year-baseline.json`.

## Fixes

1. **F-06:** either compute board/group keys from `observabilityReportKey` (and persist it) or remove the documentation claim that the key groups results.
2. **F-07:** allow scenario-driven missing runs, or make the downgrade explicit in the scenario result so parity can be tested through the public scenario surface.
3. Add a committed fidelity parity artifact and a unit test asserting equal hashes across levels for a fixed short horizon.
