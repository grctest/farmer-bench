# Stage 8 — Settlement and evidence

**Committed artifact (committed-artifact).** `docs/reference/scripted-year-baseline.json` has `livestock_cull_auction`, but `src/farmbench/runner/scripted.ts:1216-1226` calls `cull_livestock`, not `manage_livestock action:auction`. No committed scenario drives the sealed-bid tool, so there is no artifact for reserve-met cash deductions or reserve-failed loss (finding F-02).

**Verified reality.** The sold path is real: runtime-probed net cash 337c after commission/shrink/yardage, with the animal removed and a ledger post. The unsold path is a genuine defect (F-01, HIGH): no cash, no loss, no state change. The mechanic is therefore partly cosmetic — precisely the reserve-failure half.

**Fix (F-02).** Add `livestock_sealed_auction` with a reserve-met run (assert `cash` delta = net, herd reduced, fee breakdown) and a reserve-failed run (assert an unsold marker, a real loss posting and unchanged herd).

Grounding: `lat.md/cli-and-operations.md` (reference year), `lat.md/scoring.md`, `lat.md/livestock.md`.
