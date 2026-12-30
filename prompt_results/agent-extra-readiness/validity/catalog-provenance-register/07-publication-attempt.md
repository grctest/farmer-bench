# 07 — Publication attempt

## Scope

Attempt to publish an untagged-constant evidence envelope through the public `farmbench validity` / `farmbench publish` surface.

## Public surface

- `farmbench validity <evidence.json>` and `farmbench publish <evidence.json>` call `evaluatePublicationGate` (`src/farmbench/cli.ts`, `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`).
- The gate compares `evidence.catalogProvenance.provenanceHash` with live `catalogProvenanceRegister().provenanceHash`, compares `counts.untagged` with live counts, and runs `catalogProvenanceGate` (`src/farmbench/validity/gates.ts#catalogProvenanceGate`).
- `evaluatePublicationGate` also recomputes the live catalog provenance in `collectAutomatedValidityEvidence` (`src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence`).

## Seed-1 publish attempts

Three evidence files were generated from the live seed-1 register and passed to `bun src/farmbench/cli.ts publish`:

| Envelope | Exit | `catalogProvenanceProblems` |
|---|---|---|
| `evidence-live-provenance.json` | 1 | none (other gates fail: V1–V11) |
| `evidence-stale-provenance.json` | 1 | `catalog provenance hash does not match the live register` |
| `evidence-untagged-count.json` | 1 | `catalog provenance untagged count does not match the live register`; `1 untagged catalog constants` |

The in-process publication attempt with an actually injected untagged inventory constant (`probe-04`) likewise returned `allowed: false` with `catalogProvenanceProblems: ['1 untagged catalog constants']`.

## What works

- A stale provenance hash is rejected by the public CLI.
- An untagged count is rejected by the public CLI and by the live gate.
- `catalogProvenanceGate` is wired into `allowed`, not just reported as advisory (`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`).

## What is broken or missing

- **The untagged signal only exists if the constant is in `CATALOG_CONSTANT_BINDINGS` or the registers.** A price constant outside the manual inventory produces no untagged count and no provenance problem; the publication gate would not see it (finding F1).
- **The publication gate does not revalidate the run's `catalogHash` against the live bundle.** It compares the register metadata hash only; `ResultProvenance.catalogHash` and `AttemptRunConfigIdentity.catalogHash` are not checked against `loadCatalogBundle().hash` here (finding F2).
- The evidence envelopes in this probe are intentionally incomplete for V1–V11; they demonstrate the catalog-provenance branch, not a fully publishable season. A real publication also requires the fairness, completion, archive, calibration and harness evidence.

## Fix

- Add a publication check that every attempt's `catalogHash` equals the live `loadCatalogBundle().hash` and that its `catalogProvenanceHash` equals the live register hash.
- Keep the `catalogProvenanceGate` wired, but fix the label/standing wording so readers know it is an actual gate.

## Evidence

- `probes/probe-05-publication-attempt.seed1.ts` / `.out`.
- `probes/publish-evidence-live-provenance.out`, `publish-evidence-stale-provenance.out`, `publish-evidence-untagged-count.out`.
- `probes/probe-04-untagged-injection.seed1.out`.
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`.
