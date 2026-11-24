# Stage 4 — Routine procedures (v4)

**Works.** Dehorning, tagging, hoof trimming and dental checks are available via `manage_livestock`/`husbandry_task` with a working species gate (`SPECIES_NOT_ALLOWED` at `src/farmbench/engine/routine-husbandry.ts:116-118`), and hoof-trim sessions can be scheduled and completed (`src/farmbench/engine/herd-work.ts:205-226`, F6 FIXED). Records are bounded and complications seeded.

**Still-open.** Operator skill is now consulted in one path (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:707`), but the owner-only path still defaults to 1 (`:1326`) and `skill` is absent from the advertised schema, so `SKILL_TOO_LOW` cannot fire for the persona. Recent labor work (failed-review withholding, `OPERATOR_EXHAUSTED` delegation blocks) affects crewed farms only. Cost is `procedure.costCents * max(1, herd.head)` (`routine-husbandry.ts:126-129`), with no per-head basis disclosed (F12).

**Fix.** Add `skill`/`operatorSkill` to fallback keys; publish the per-head basis or switch flock procedures to a flat muster fee. Source-verified, runtime not re-probed.
