# Stage 8 — Settlement and evidence

**Committed artifact (committed-artifact).** `docs/reference/scripted-year-baseline.json` has a `livestock_cull_auction` scenario, and `src/farmbench/runner/scripted.ts:1216-1226` calls `cull_livestock`, not `send_to_processing`. No committed scenario books a processing receivable and advances to its due day, so there is no artifact showing the 14-day receivable-to-cash delta or herd change (finding F-01).

**Verified reality.** Send → acceptance → slot → dressed receivable → Night cash is a complete source-verified caller chain; the queue and capacity reads are runtime-probed. The mechanic is not cosmetic. Remaining defects are observability (F-02), a dead duplicate helper (F-03) and hard-coded dressing shares (F-04).

**Fix (F-01).** Add `processing_receivable`: call `send_to_processing` on a ready herd, record the scheduled amount and due day, advance 14 days, assert `cash` increased and `receivables` decreased by that amount, and assert the herd head-count change.

Grounding: `lat.md/cli-and-operations.md` (reference year), `lat.md/scoring.md`, `lat.md/livestock.md`.
