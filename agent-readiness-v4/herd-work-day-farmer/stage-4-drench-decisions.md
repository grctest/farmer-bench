# Stage 4 — Drench decisions (v4)

**Fixed (HW-1/HW-2/HW-4/HW-5/HW-6).** `runDrenchDecision` now reads real `lastDrenchProduct`, derives `rotated`, passes FEC inputs to `drenchEfficacy`, applies risk-driven selection pressure (which can be negative for a rotated targeted drench), stores the accumulator, and returns a rich result (`engine/herd-work.ts:252-324`). FEC defaults from `herd.parasiteProgramme` (`tools/registry/herd-work.ts:40-48,148`); treatment ids include the session id (`:283-290`). Verified by `tests/unit/engine/v3-livestock-fixes.test.ts:186-275` and `tests/unit/engine/v3-crossfile-notes.test.ts:135-156`.

**Still open (HW-8).** No species/product validation on a mustered drench. Source-verified, runtime not re-probed.
