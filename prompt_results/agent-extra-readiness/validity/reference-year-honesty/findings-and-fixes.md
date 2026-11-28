# Findings and fixes — reference-year-honesty farmer

Two open findings. The "boolean-only drift passes mismatched numbers" seam is RESOLVED and removed.

## F-03-01 (HIGH) — Committed reference artifact currently fails its own drift check

**Claim under audit:** The checked-in reference year must match a fresh recomputation from committed seeds.

**Live-caller chain / source:** `scripts/check-reference-year.ts:28-29` reads via `readReferenceArtifact` (`reference-year-common.ts:62-67`) and recomputes via `computeReferenceAttempts` (`:22-59`); comparison at `:74-95` and prose check at `:107-120`.

**Evidence:** [runtime-probed] `bun run reference:check` → exit 1 with: `finalHash drift for seed 2`, `terminalNavCents drift 8632619 != 8626432`, `profitCents drift -26548381 != -26554568`, `README.md profit figures drift`, `lat.md/validity-evidence.md profit figures drift`. [committed-artifact] committed seed-2 values `-26548381` / `8632619` / hash `5d97fa92…`.

**Agent impact:** Every `bun run check` fails; the published reference numbers no longer describe current source, so reference-year evidence is not honest.

**Exact fix:** Operator action (out of scope here): run `bun run reference:year`, review the seed-2 economics change, update the two prose figures, then re-run `reference:check`. Do not hand-edit the artifact.

## F-03-02 (MEDIUM) — Drift verdict is console-only for the release path

**Claim under audit:** The reference-year verdict should gate a staged release decision.

**Live-caller chain / source:** `reference:check` is in `package.json:15` (`bun run check`) but absent from `scripts/release.ts#RELEASE_COMMANDS` (`:94-119`); `ReferencePolicyEvidence` (`gates.ts:114-118`) has no live producer, and `collectAutomatedValidityEvidence` (`evidence.ts:123-151`) leaves V5 opt-in.

**Evidence:** [source-verified] caller chain above; [runtime-probed] collection JSON has no referenceYear field.

**Agent impact:** A season can pass the release workflow despite reference-year drift; the gate is cosmetic for publication.

**Exact fix:** Add `collectReferencePolicyEvidence()` wired to `computeReferenceAttempts`/the drift check and include it in V5 and `RELEASE_COMMANDS`.


## Now-fixed items (removed from the open finding count)

- **F-03-R1 — Boolean-only drift comparison — RESOLVED:** `check-reference-year.ts:83-95` compares four numeric fields plus `finalHash`, `outcome` and `profitable`. [runtime-probed] numeric-only drift for seed 2 was detected while the boolean agreed. [committed-artifact] fix `e52d9538` (2026-11-20).
- **F-03-R2 — Profitability floor — INTENTIONAL, NON-FINDING:** The check deliberately does not require profit: all three committed attempts are unprofitable and accepted. The one-cent `PUBLISHED_PROFITABILITY_FLOOR_CENTS` (`:21`) only enforces flag consistency (`:48-63`), as documented at `lat.md/validity-evidence.md:11`.
- **F-03-R3 — Publication is a script — CONFIRMED:** `release.ts#runReleaseWorkflow` is `dryRun:true` and writes `dist/release.json`; no dispatcher publish tool exists. [source-verified] `release.ts:25-38,122-198`.
