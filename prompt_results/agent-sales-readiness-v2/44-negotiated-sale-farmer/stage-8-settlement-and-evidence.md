# Stage 8: Settlement and evidence

Does a fixed-seed 365-day year show agreed-price cash landing?

## Design intent

lat.md/validity-evidence#Baselines.

## Source-verified evidence

- None of the 12 scenarios in `docs/reference/scripted-year-baseline.json` opens or settles a negotiation; `src/farmbench/runner/scripted.ts` has no negotiation tool call.
- The settlement chain is source-verified only (`advanced-systems.ts:560-668`).
- Fixed-seed probe blocked by EIO (README Probe note); no runtime result claimed.

## Verdict

GAP — no committed artifact proves agreed-price cash or out-of-band rejection.

## Finding (MEDIUM)

No seed-1 scenario exercises a negotiation round or the hard-band rejection.

**Evidence:** scripted-year-baseline.json; scripted.ts

**Fix:** Add a `negotiated_sale` scenario that opens a session, submits several offers, settles in band, and attempts a caller `priceCents` override; assert cash delta and rejection code.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
