# Stage 8: Settlement and evidence

Does a fixed-seed 365-day year show auction proceeds and unsold loss landing?

## Design intent

lat.md/validity-evidence#Baselines.

## Source-verified evidence

- The baseline's `livestock_cull_auction` scenario calls `cull_livestock` (`scripted.ts:1216-1226`) rather than `manage_livestock action:auction`; no seeded auction ladder/reserve comparison is committed.
- Proceeds posting is source-verified (`registry-livestock-depth.ts:407-418`); unsold loss is absent (stage 6).
- Fixed-seed probe blocked by EIO (README Probe note).

## Verdict

GAP — no committed artifact exercises the sealed-bid auction tool.

## Finding (MEDIUM)

No reference-year scenario drives `manage_livestock action:auction`, so neither proceeds nor unsold loss has artifact evidence.

**Evidence:** scripted.ts:1216-1226; scripted-year-baseline.json

**Fix:** Add `livestock_sealed_auction` with reserve-met and reserve-failed runs; assert cash/herd deltas and the new unsold loss posting.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
