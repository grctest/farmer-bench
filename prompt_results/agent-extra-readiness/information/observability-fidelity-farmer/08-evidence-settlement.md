# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that fidelity is view-only, or does it leak into state?

## What works

- **Deterministic, replayable basis.** `src/farmbench/core/rng.ts#uniform` is stateless and seed/stream/day/phase/index addressed (`lat.md/simulation.md#Determinism` lines 25–31); `canonicalHash` orders keys by UTF-16 code units (`lat.md/state-model.md#Canonical envelopes` lines 15–21). A `--seed 1` year is byte-replayable.
- **Fidelity evidence is explicitly labelled.** `applyObservability` publishes `observability: { level, reportKey, notes }` (lines 202–209, 231–238, 266–274); `run-provenance.ts` line 71 records `observabilityLevel` from config; `results.ts` lines 594–596 carries `observability` into records. So a manifest can say which level produced a view.
- **No seed in public artifacts.** `results.ts#stripPrivateArtifactFields` removes the seed key set before export (`lat.md/runner-internals.md#Results and provenance` line 53); `reportKey` does not contain the raw seed string as a substring (test `tests/unit/runner/agent-surface.test.ts` lines 209–217).

## What is broken or missing

- **F4: `reportKey` is a brute-forceable commitment, not a secret.** `observabilityReportKey` (`observability.ts` lines 277–289) hashes `{ domain: 'farmbench-observability-report-v1', level, seed }` with `canonicalHash`. The domain salt is a fixed public constant in source; for a guessable seed such as `--seed 1`, anyone can recompute the key offline and confirm the seed. The doc calls it a "one-way commitment" that keeps the raw seed out of the key (`lat.md/providers.md#Fidelity and perturbation` line 63), but the test only checks that the literal seed string does not appear (`agent-surface.test.ts` lines 213–214), not resistance to enumeration. **Resolved since prior audit:** the prior report (F1) described the key as *unsalted*; a fixed domain salt was subsequently added. The underlying guessability concern remains for low-entropy seeds.
- **F9: `runScenario` reports contradictory levels.** `scenario-library.ts#runScenario` lines 792–806 sets `observabilityLevel = driver.runConfig?.observabilityLevel ?? scenario.observability ?? 'full'` and then `observability = observabilityLevel === 'missing' ? 'full' : observabilityLevel`. The driver can actually run at `missing` (`lifecycle-drivers.ts` lines 1142–1150, 1186–1197 pass the level through), so the result's `observability: 'full'` disagrees with its `observabilityLevel: 'missing'`. A manifest keyed on `observability` mislabels the run; the downgrade is silent.
- **F8: `missing` leaves sibling totals as an inference channel.** The missing branch recomputes `fieldCount`, `workOrderCount`, `workOrderIds`, `noticeCount` (`observability.ts` lines 242–275) but leaves NAV/finance/inventory totals unchanged; the metadata explicitly says "sibling totals remain as originally reported" (line 468). An agent can subtract visible entries from a total to infer the count of omitted records (not their contents). This is a deliberate limitation, not a state leak.
- **No executed cross-level A/B artifact** (operator forbade probes). "Fidelity is view-only" is verified by caller chains, not by a committed `--seed 1` comparison of post-call state hashes across all four levels.

## Evidence

- `src/farmbench/runner/observability.ts#observabilityReportKey` lines 277–289; `#applyObservability` 185–275; `#projectValue` root metadata 461–475.
- `src/farmbench/runner/scenario-library.ts#runScenario` lines 748–812 (validator restricts scenarios to `full|noisy|delayed` at lines 665–668).
- `src/farmbench/runner/lifecycle-drivers.ts` lines 1142–1150, 1186–1197; `src/farmbench/runner/run-provenance.ts` line 71; `src/farmbench/runner/results.ts` lines 594–596.
- `tests/unit/runner/agent-surface.test.ts` lines 209–217.
- `lat.md/providers.md#Fidelity and perturbation` lines 59–64; `lat.md/runner-internals.md#Results and provenance` line 53.

## Fix

- F4: replace the fixed public salt with a per-run random salt (published alongside the key) or simply use the public run id for grouping; stop describing the value as a seed-hiding commitment.
- F9: either honour `missing` end-to-end (remove the `=== 'missing' ? 'full'` downgrade) or set both fields to the effective level and emit an explicit `observabilityDowngraded: true` marker.
- F8: recompute dependent totals from the visible subset and mark them partial, or keep the current note (already honest).
- For an executed guarantee, add a committed fixed-seed manifest comparing post-call state hashes across levels (not run here).
