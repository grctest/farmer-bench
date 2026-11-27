# Code-quality prompt: The evidence-chain verifier

You are improving FarmBench's provenance chain from season-seed commitment through attempt hashes and archive seals to sealed result records. The purpose is to make every published claim recomputable and ensure no link trusts supplied evidence over recomputed truth.
 The focus is recomputable hash and provenance chains.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/evidence-chain-integrity/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/test", or "consolidate" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/validity.md#Independent verifiers` — which verifiers must recompute rather than trust.
- `lat.md/validity-evidence.md#Automated evidence assembly` — how evidence is gathered and sealed.
- `lat.md/runner-internals.md#Results and provenance` — result records, fingerprints and field hygiene.
- `lat.md/code-quality-improvements.md#Determinism and canonical shape` — byte-identical hashing at a fixed seed.

From these documents first, understand what each hash covers, which fields are excluded, and where a supplied value could enter a link.

## 2. Adopt the role

Adopt the perspective of a senior TypeScript engineer responsible for the contract under review. You may propose edits to source and backlinks, but you must not change runtime behavior or values in this pass. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the loop

Walk the docs and the source together, checking that each claim has a live implementation owner and that no drift is hidden behind a generated artifact.

1. **Chain inventory** — trace the full chain and record the input projection at every hop.
2. **Excluded fields** — confirm evidence-only fields such as latency, warnings, and telemetry errors are excluded from scored-core hashes and no wall-clock value enters a link.
3. **Verifier recomputation** — verify verifiers recompute seed commitments and archive roots, and that a missing verifier fails closed.
4. **Attempt ordering** — check attempts are normalized before sealing so interleaving cannot change the bundle binding.
5. **Validation** — propose only changes that keep hashes byte-identical; attach reference-year, golden, gate, and `lat check` output.

## 4. Verify reality against intent in the codebase

Go beyond the doc list into the implementation. Check that every proposed change points at a symbol that actually exists and still owns the behavior the section claims. Specifically verify:

- `src/farmbench/season/manifests.ts#attemptContentHash`, `src/farmbench/season/manifests.ts#sealManifestContentHashes` — the manifest links.
- `src/farmbench/runner/results.ts#resultProvenanceFingerprint`, `src/farmbench/runner/results.ts#verifySealedRunResultRecord` — the sealed result links.
- `src/farmbench/validity/gates.ts#ValidityVerifiers`, `src/farmbench/validity/production-verifiers.ts#productionVerifiersSatisfied` — that verification fails closed.

## 5. Scope guardrails

Keep scope on implementation structure and provenance. Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated — this prompt is not a cleanup pass. Do not edit generated instruction files, `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**`.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/evidence-chain-integrity/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Attach reference-year output, golden hashes, gate output and `lat check` as evidence that the proposed change preserves behavior.
