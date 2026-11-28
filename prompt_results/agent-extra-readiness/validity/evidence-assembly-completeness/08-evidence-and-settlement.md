# Stage 8 — Evidence and settlement

Verdict: partial. Evidence: source-verified + runtime-probed.

Observable artifacts: `--collect` emits `evidence`, `coveragePass`, `performanceProfile`, `performanceParity`, `report`, `verifierResults`, `verifiersSatisfied`, `publishable`, `missing` and optional `baselineGate`; `--out` writes the same JSON. `validity publish` (`evaluatePublicationGate`) emits `allowed`, `reason`, `report`, `verifierResults` and `evidenceComplete` (`publish-gate.ts:17-24,66-73`).

Settlement is unchanged: no completeness helper writes state, cash, ledger or NAV — collection reads catalogs, harnesses and archive manifests only. The observable effect is a CLI exit code and, on the publish path, the `allowed`/`reason` decision.

Agent visibility gap: no dispatcher tool or `buildObservation` field carries completeness (E15-F5), so an agent playing the season cannot inspect its own bundle through the public tool surface.
