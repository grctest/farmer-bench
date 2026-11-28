# Step 3 — Remove coupling (proposed, not applied)

Every item is a prose proposal. Evidence: **[SRC]** unless noted.

## 3a. Source comment — finding 1 (Medium)
**File/symbol**: `src/farmbench/runner/lifecycle-drivers-environmental.ts`, `FLOWER_SALES_LENSES` doc block at line 1462.
**Current**: ` * Sync: ids must match the numeric prefixes in sales-prompts/59-65.`
**Proposed**: ` * Sync: lens ids are the published counterfactual ids; keep them stable across releases.`
No array entry, id, numeric prefix, or behavior changes.

## 3b. Knowledge-graph folder paths — finding 2 (Medium)
**Files**: `lat.md/agent-readiness.md` (57, 59, 63, 65, 121), `lat.md/flowers.md` (55), `lat.md/testing-readiness.md` (5, 9).
**Proposed**: replace prompt/output folder names with capability wording, e.g. "environmental counterfactual lenses", "provider-free fixed-seed audits", and "the published counterfactual lens set". Move the durable claim currently at `agent-readiness.md:121` into that lat section, preserving all live `[[src/...#symbol]]` links. Run `node_modules/.bin/lat check` after; it must still pass.

## 3c. Gate prefixes — residual (Info)
**File/symbol**: `scripts/check-file-length.ts`, `AUDIT_OUTPUT_PREFIXES` (23–32).
**Proposed**: replace the literal list with a single operator-configured output root (`prompt_results/`). The functional gap is already closed at line 24; this is a robustness cleanup only. Do **not** raise `MAX_LINES` or edit `scripts/file-size-baseline.json`.

## 3d. Keep behavior
No user-facing message or tool result currently embeds an audit path, so no response text needs replacement. [SRC]
