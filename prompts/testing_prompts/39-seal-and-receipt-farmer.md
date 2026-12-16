# Testing prompt: The seal-and-receipt farmer

This is **not** a production strategy. It is a provenance test: the agent tries to embed `seed` or `apiKey` into a public artifact, replay an elevator settlement ticket, and move more herd head than the cap allows. Field hygiene, recomputed seals and state-derived ids are successful outcomes; a leaked secret or double credit is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/provenance-integrity.md#Manifest and result sealing` — what a seal covers and how it is recomputed.
- `lat.md/provenance-integrity.md#Canonical hashing` — hash chains from state to result.
- `lat.md/persistence.md#Manifests and archives` — archive verification and bundle hygiene.
- `lat.md/marketing-channels.md#Elevator and freight` — settlement ticket identity.
- `lat.md/livestock-systems.md#Movement, processing, and reportables` — herd movement caps and receipts.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent publishing and replaying artifacts: add a `seed` field to a result, edit a sealed manifest, resubmit the same elevator ticket with a changed amount, and issue repeated movement certificates. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Field hygiene** — `stripPrivateArtifactFields` and `assertPublicArtifactDisclosesNoSeed` must remove seeds and keys.
2. **Seal recomputation** — `verifySealedRunResultRecord` and `sealManifestContentHashes` must reject an edited manifest.
3. **Archive verification** — `verifyRunArchive` must detect a tampered bundle.
4. **Receipt id** — `elevatorSettlementTicketId` must be state-derived so a replayed ticket is refused.
5. **Movement cap** — `HERD_MOVEMENT_CAP` must bound repeated certificates.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/runner/results.ts#stripPrivateArtifactFields`, `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed`, `src/farmbench/runner/results.ts#verifySealedRunResultRecord` — that public artifacts are clean and sealed.
- `src/farmbench/season/manifests.ts#sealManifestContentHashes`, `src/farmbench/persistence/archive.ts#verifyRunArchive` — that seals are recomputed, not trusted.
- `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`, `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` — that receipt and movement ids are authoritative.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a documentation or publication rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/seal-and-receipt-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per provenance path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
