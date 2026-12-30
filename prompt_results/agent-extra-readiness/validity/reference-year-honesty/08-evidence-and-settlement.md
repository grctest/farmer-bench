# 08 — Evidence and settlement: is the verdict live and gating?

## Does a fixed-seed 365-day year produce an observable pass/fail?

Yes, through three distinct paths.

### Path A — the evidence script (`scripts/check-reference-year.ts`)

- Full mode recomputes all three seeds and all 120 lens counterfactuals and exits 0/1 with a per-field problem list; `--explain` emits a JSON diff.
- Partial mode (`bun run reference:check:quick`, `--seeds 1 --lenses 1`) prints `partial — not full verification …` and still exits 1 on drift.
- The check is read-only and never writes the artifact; `bun run reference:year` regenerates it.

### Path B — the release workflow (`scripts/release.ts#runReleaseWorkflow`)

- `RELEASE_COMMANDS` includes `{ name: 'reference-check', command: ['bun','run','reference:check'] }` at `scripts/release.ts:188`. A nonzero exit sets `blockedBy = 'reference-check'` and stops the workflow (`scripts/release.ts:295-303`), so the drift verdict **does gate the release workflow**.
- The workflow is a dry-run script; publication is not a public tool (`get_validity_status` only).

### Path C — the V5 validity gate (`ReferencePolicyEvidence`)

- `src/farmbench/validity/gates.ts#ReferencePolicyEvidence` (`:199`) is consumed by `evaluateReference` (`:1049`) and the `V5` gate (`:630-634`).
- `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` calls `referencePolicyEvidenceFromArtifact()` (`:142`) and installs `verifyReference: () => referencePolicy` (`:184`), so V5 fails closed without a verifier.
- `probes/probe-v5-gate.seed1.ts` observed:
  - matching `v5` evidence → `V5 pass: true`;
  - a numeric-only tamper (`navCents` +1, `profitCents` +1, `profitable` unchanged) → `V5 pass: false`, `recomputed=mismatch`;
  - a lot-count mismatch → `V5 pass: false`, `recomputed=mismatch`;
  - missing `verifyReference` → `V5 pass: false`, `recomputed=verifier missing`;
  - absent `v5` section → `V5 pass: false`, `required evidence was not supplied`.
- V5 is part of the strict release profile (`STRICT_RELEASE_GATE_IDS` includes V5); `scripts/validity-gates.ts --collect` returns `publishable:false` if V5 fails.

## What V5 does not verify

`referencePolicyEvidenceFromArtifact` reads `docs/reference/scripted-year-baseline.json` directly and recomputes aggregate fields from it. It does **not** re-run the driver, does **not** verify the artifact's `artifactHash` seal, and does **not** compare a recorded per-attempt hash against a fresh run. It does verify per-attempt arithmetic (`terminal - opening === profit`), `profitable === profit > 0`, `outcome === 'completed'`, and builds an `attemptsHash` from `{seed, finalHash}`.

Consequence: a self-consistent, hand-edited artifact plus matching `v5` operator evidence would pass V5 and the strict gate profile. Only `reference:check` (Path A) performs the driver recomputation. V5 is **artifact-consistency** evidence, not drift evidence.

## Runtime wiring (`probes/probe-wiring.seed1.ts`)

- `referenceCheckInRelease: true`.
- `productionReferencePolicyNonNull: true`; the verifier returns `{ ticks: 1460, navCents: 38179761, ..., profitCents: -67152153, profitable: false, harvestedCropLots: 0, attemptCount: 3, attemptsHash: … }`.
- No public publish tool; only `get_validity_status` exists.

## Settlement

- A fixed-seed 365-day scripted year settles through the same dispatcher/engine as a played run; the recompute is not cosmetic — it is the only check that proves the committed artifact matches the live driver.
- The recompute path is genuinely derived from the seed (see 04) and the verdict is observable from a script exit code, a release-step block, and the V5 gate.
- **Current tree state (`runtime-probed`):** the fresh seed-1 recompute does not match the committed artifact (opening NAV 22,178,500 vs 35,110,638; terminal 9,068,938 vs 12,064,668; profit -13,109,562 vs -23,045,970; different `finalHash`), and the verbatim check comparison exits 1. The release step `reference-check` therefore blocks the release workflow on this tree (F0).

## Findings

- **F0 (high):** the committed reference-year artifact is stale and fails its own drift check (`probes/probe-recompute.seed1.out`, `probes/probe-drift-check.seed1.out`). Regenerate with `bun run reference:year`.
- **F1 (medium):** V5's `ReferencePolicyEvidence` is artifact-derived, not driver-derived, and does not verify the artifact seal (`src/farmbench/validity/reference-artifact.ts:33-116`). Only `reference:check` can catch driver drift; V5 can be satisfied by a consistent edited artifact.
- **F3 (medium):** the reference-year drift verdict does not appear in `scripts/validity-gates.ts` output or in `get_validity_status`; an agent reading the validity surface sees no reference evidence status.
- **F4 (low):** the committed artifact is unsealed (`artifactHash` absent).

