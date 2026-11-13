# 09 — Docs enrichment (no deletions)

Source: PRAC-10 (as amended: enrich in place, delete nothing).

## Goal

Raise the signal of every existing comment without removing any. Coverage stays ~100%;
tautological comments gain purpose, ownership, and sync-contracts so the refactored
structure (tasks 05–08) is readable.

## Background (as-is)

- Near-100% symbol JSDoc coverage, but low-signal: `/** Named X variant used across Y */`
  (~40× in `catalog/schemas.ts`/`state/types.ts`), `/** Shared X constant used across X calculations */`
  (`core/units.ts:5,14`). Design-heavy files (`state/types.ts` 1246 lines, `invariants.ts`,
  `tick.ts`) carry one-liners where rationale is needed most.
- Per-directory READMEs exist (10 dirs — keep and update where structure changed in tasks 05–07).

## End state

1. Every existing comment retained; low-signal comments enriched in place with:
   purpose (why it exists), ownership (which module/domain owns it), sync-contract
   (what must stay consistent: filenames, order, units, authority, valid range).
2. Module headers in `state/*`, `invariants.ts`, `tick.ts` state ordering/ownership rationale.
3. `Shared X constant` family documents units + source/authority + valid range.
4. READMEs updated to match the post-refactor layout (registry domains, state modules, CLI commands).

## Step plan

1. Codify the convention once (one paragraph in `CONTRIBUTING.md` or the audit folder):
   `Purpose: / Owner: / Sync:` — then apply file by file, starting with `state/*`, `invariants.ts`,
   `tick.ts`, `core/units.ts`, `catalog/schemas.ts`.
2. Example pattern to replicate:
   ```ts
   /**
    * Canonical crop key.
    * Purpose: joins catalog JSON, CROP_IDS order, and tool args.
    * Sync: must match filenames in catalog/data/crops/ and CROP_IDS order.
    */
   ```
3. Update the 10 per-directory READMEs for moved modules (no README deletions).
4. Review pass: `git diff --stat` should show comment-line additions, zero comment-line deletions
   (verify with `git diff -U0 | grep '^-' | grep -v '^---'` containing no removed `//` or `/**` lines —
   any hit must be a move, not a deletion, with justification).

## Acceptance criteria

- [ ] Zero comments deleted (diff check above passes; moves justified).
- [ ] `CropId`-family + `Shared X constant`-family + `state`/`invariants`/`tick` headers enriched per convention.
- [ ] READMEs match the refactored tree (tasks 05–07 paths correct).
- [ ] `bun run check` + `bun test` green (docs-only, but lint covers comment-adjacent formatting).

## Fidelity guardrails

- Docs only: no code-semantics changes in this task. Any behavior edit discovered while documenting
  becomes a new finding for the owning task's backlog, not a drive-by fix.

## Risks / notes

- Do last-but-one (before perf) so prose describes final structure. Large diff by line count;
  review by sampling per directory.
