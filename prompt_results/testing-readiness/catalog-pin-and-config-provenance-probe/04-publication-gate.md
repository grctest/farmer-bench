# 04 — Publication gate

## Scope

Two differently configured runs cannot land on the same ranked board, and publication evidence is verified rather than trusted.

## Design basis

- `lat.md/validity.md` — publication gates V1–V13 require verified evidence; V1 fairness checks model parity for rules, tools, settings and all five run knobs; V10 blocks small ranked samples.
- `lat.md/provenance-integrity.md` — result provenance and leaderboard identity tie catalog, rules, scoring and engine build to one result.
- `lat.md/runner-internals.md` — `buildLeaderboard` rejects mixed provenance identity and missing NAV bases.

## Code reality

- `src/farmbench/runner/results.ts#buildLeaderboard` (line 1212) enforces one `resultProvenanceIdentityKey` across all records (line 1244) and refuses mismatches at line 1249.
- `src/farmbench/runner/rankability.ts#rankabilityConfigurationKey` (line 88) normalizes absent fields to `null`, so an unproven configuration cannot accidentally match a board key.
- `src/farmbench/validity/gates.ts#evaluateFairness` (line 813) compares every model's seed set, start state, prompt, rules, tools, settings, inspection probability, stance, difficulty, observability and perturbation.
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` requires `report.publishable`, satisfied verifiers, complete evidence, catalog provenance, operator-evidence integrity, rerun and baseline checks before `allowed` is true.
- `src/farmbench/validity/disclosure.ts#evaluateDisclosureGate` calls `assertSameAdapterEntry`, which delegates to `detectAdapterDrift` in `src/farmbench/validity/bundles.ts#detectAdapterDrift` (line 89).

## Runtime probe

- `buildLeaderboard` refused two runs differing on any of the 14 provenance fields (see [03-config-in-provenance.md](03-config-in-provenance.md)).
- `assertSameAdapterEntry(base, altered)` with a changed `spatialCellM` threw `adapter drift requires a separate leaderboard entry`.
- The full `evaluatePublicationGate` CLI path was not executed in this probe; the board-builder refusal was executed directly.

## Observed state changes and score effects

- Refusal is a thrown `TypeError` before a `Leaderboard` object is returned; no ranked row or score is emitted.
- Live scored cards currently cannot be created because `scoreFarmRun` returns two fields absent from `NavBreakdownSchema` (`fieldTileNavCents`, `npcCapacityAdjustmentCents`). `createRunResultRecord` throws `TypeError: Invalid run result record: /score/opening must NOT have additional properties ...`. This is recorded as F-01 and is a blocker for the full publication path.

## Evidence class and outcome

- `runtime-probed` (board separation, adapter assertion, score-schema blocker)
- `source-verified` (V1 fairness, publication-gate wiring)
- **Outcome: PASS at the board-identity guard; findings F-01, F-04.**