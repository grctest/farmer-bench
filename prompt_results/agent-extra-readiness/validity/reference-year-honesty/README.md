# Prompt: The reference-year-honesty farmer

Audit of `prompts/extra-prompts/validity/03-reference-year-honesty-farmer.md`.
Re-derived from the current tree with fixed-seed (`--seed 1`) probes on 2026-12-29;
fixes implemented on 2027-01-01 (see [Implementation status](findings-and-fixes.md#implementation-status-2027-01-01)).

## Verdict

**The mechanism is honest and now fully wired; the committed artifact still fails it (F0 blocked).**

- **F0 BLOCKED — stale baseline.** `docs/reference/scripted-year-baseline.json` is unsealed, still labelled `ruleset: "standard"` (shipped config resolves `realism_v1`), records no `difficulty`/`catalogHash`, and its seed-1 numbers drift from a fresh recompute (opening NAV `35,110,638` vs `22,178,500`, terminal `12,064,668` vs `9,068,938`, profit `-23,045,970` vs `-13,109,562`, different `finalHash`). Regenerating requires a full 365-day seed-1..3 run (`bun run reference:year`), which was prohibited, so the artifact was left untouched and every check fails closed: `probes/probe-artifact-header.out` records `artifact ruleset standard != current realism_v1`, `artifact difficulty undefined != current standard` and its shipped problems include "artifact is unsealed (no artifactHash); regenerate with `bun run reference:year`".
- **F1–F8 implemented** (see [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2027-01-01)):
  - V5 (`referencePolicyEvidenceFromArtifact`) now requires a valid content seal and returns `null` (fail closed) while the artifact is unsealed (`F1`).
  - The 1-cent floor helper runs on the **recorded** attempt rows, where it has teeth, beside the recorded-vs-recomputed `profitable` compare (`F2`).
  - `get_validity_status` exposes a read-only `referenceYear` block and `scripts/validity-gates.ts --collect` emits a `referenceCheck` block (`F3`).
  - Ruleset/difficulty/seal drift fail closed via `referenceArtifactMetadataProblems` (`F4`).
  - `computeReferenceAttempts({ seeds })` replaces the duplicated bounded loop; the bounded path delegates to the published partial attestation (`F5`).
  - `harvestedCropLots` comparison has a dedicated harvested-lot fixture (`F6`).
  - `lat.md/validity-evidence.md` describes the real enforcement, no longer the dead floor claim (`F7`).
  - `collectPartialReferenceEvidence` has a live caller in the partial drift check and its `gate.verdict` is surfaced (`F8`).
- No minimum-profit floor exists: the committed reference year is unprofitable for all three seeds; the 1-cent floor only polices the recorded `profitable` claim and never rejects a loss.
- The drift verdict surfaces both as a hard `reference-check` step in `scripts/release.ts#RELEASE_COMMANDS` and, now, in the `--collect` `referenceCheck` block and the agent-visible `referenceYear` status; publication is still not a public tool.

## Evidence summary

| Check | Result | Class |
|---|---|---|
| Artifact carries all required attempt fields | yes — 3 seeded attempts | `runtime-probed` |
| `readReferenceArtifact` validates shape/duplicates/seal | yes — 3 malformed inputs rejected | `runtime-probed` |
| `computeReferenceAttempts` recomputes from seed | yes — seed 1 executed through the dispatcher | `runtime-probed` |
| Committed seed-1 attempt matches fresh recompute | **no** — NAV/profit/finalHash drift (F0 blocked) | `runtime-probed` |
| Artifact header matches shipped config and seal | **no** — `ruleset standard != realism_v1`, no `difficulty`, unsealed | `runtime-probed` |
| Drift check compares numeric fields, not just `profitable` | yes — NAV/profit/lots compared | `source-verified`, `runtime-probed` |
| Boolean-only drift (numbers wrong, flag consistent) | **fails** — 3 drift problems | `runtime-probed` |
| Real check comparison vs fresh recompute | **fails** (exit 1) | `runtime-probed` |
| No minimum-profit rejection | yes — unprofitable year verifies | `runtime-probed` |
| 1-cent floor polices the recorded `profitable` claim | yes — applied to committed rows (F2) | `source-verified`, `runtime-probed` |
| V5 recomputed from artifact gates release | yes via `createProductionVerifiers` | `runtime-probed` |
| V5 accepts an unsealed/tampered artifact | **no** — returns `null`, fails closed (F1) | `runtime-probed` |
| Agent-visible validity tool exposes reference status | yes — `referenceYear` block (F3) | `runtime-probed` |
| Validity collection exposes the reference-year verdict | yes — `referenceCheck` block (F3) | `runtime-probed` |
| Publication is a public tool | **no** — only `get_validity_status` | `runtime-probed` |
| Committed artifact sealed | **no** — `artifactHash` absent (F0/F4) | `runtime-probed` |
| `collectPartialReferenceEvidence` has a live caller | yes — `scripts/check-reference-year.ts` partial mode (F8) | `source-verified` |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-reference-run.md](02-reference-run.md)
- [03-artifact-read.md](03-artifact-read.md)
- [04-independent-recompute.md](04-independent-recompute.md)
- [05-drift-check.md](05-drift-check.md)
- [06-boolean-only-probe.md](06-boolean-only-probe.md)
- [07-profitability-floor-probe.md](07-profitability-floor-probe.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Evidence classes: `source-verified` (file/symbol pair with a live-caller chain) and `runtime-probed` (fixed-seed `--seed 1` probe output recorded under `probes/`).
- Probes run against `runScriptedFarmYears('1', 1, 'dispatcher', undefined, {allFields:true})`, `readReferenceArtifact`/`parseReferenceArtifact`, `profitabilityFloorProblems`, `evaluateValidityGates` (V5), `createProductionVerifiers`, `RELEASE_COMMANDS`, and the real `scripts/check-reference-year.ts` comparison block. No model provider was invoked.
- Probe sources and raw outputs are in `probes/`. The 2026-12-29 audit modified no source; the 2027-01-01 implementation pass changed `scripts/reference-year-common.ts`, `scripts/check-reference-year.ts`, `src/farmbench/validity/reference-artifact.ts`, `src/farmbench/validity/reference-sample.ts`, `src/farmbench/tools/registry/observe.ts`, `scripts/validity-gates.ts`, three unit test files and two `lat.md/` paragraphs. `docs/reference/scripted-year-baseline.json` was **not** touched.

