# Stage 7 — Profit

Does a fixed-seed 365-day irrigated year pay for its water and energy (`prompt` section 3.7)?

## Intended behavior

`README.md:3-9` is explicit: the shipped scripted driver is **not reliably profitable** across fixed seeds; crop yield/quality factors are partial and uncalibrated; the reference season is evidence, not a profitability claim. `lat.md/agent-readiness#Agent readiness audits:27,35` records that fixed-cost/yield calibration and a profitability floor remain open and require external economic data or a product decision.

## What works now (seed 1)

- A full season completes and is scored; the published reference for seed 1 (`docs/reference/scripted-year-baseline.json`) is `outcome: completed`, `openingNavCents 26,586,000`, `terminalNavCents 20,951,406`, `profitCents -5,634,594` (−$56,346), `harvestedCropLots 1`, `profitable: false`. Seeds 2 and 3 are also ~−$49k to −$51k.
- The water-specific costs do settle: pumping posts cash (`water-rights.ts:917-934`), buying a right posts cash (`src/farmbench/tools/registry/water.ts:111-128`), pivot service/frost arms/trough heaters post cash (`water-operations.ts:87-107`), and the skipped-winterisation burst bill posts 65,000 cents (`agronomy.ts:1053-1086`). So the debits a wallet would incur are real, not cosmetic.
- Per-pass energy at seed 1 is small (54 cents for a 10 mm pass on 40 acres), so irrigation **energy alone** is not the loss driver; the loss is the whole-farm fixed-cost/yield calibration.

## What is broken or missing now

- **IW-09 HIGH (still-open by design): no profitability floor.** Every reference seed loses ~$50k; no irrigation strategy recover within the 365-day horizon given current yield and fixed-cost calibration. `lat.md/agent-readiness:35` and the shared brief confirm this is deliberately left open pending external economic data, not a locally fixable bug.
- Water/energy economics cannot be measured in isolation because IW-03 (ET/Ky unwired) means a well-timed pass has no directly modelled yield response beyond added soil water, and IW-01 (winterisation unreachable) makes the $650 burst bill an unavoidable tax on any irrigated field. Both must be fixed before a fair "does irrigation pay" experiment is meaningful.
- NAV scoring has a water-right capital bucket (post-v2 fix, `lat.md/agent-readiness:25`), so a purchased right is not scored as pure loss; this is working.

## Exact fixes

1. Product/external-data decision (not code-local): add a calibration pass for fixed costs and yield so at least one reference seed is profitable; do not invent arbitrary constants. Track in `lat.md/agent-readiness` and the reference baseline rather than this audit.
2. After IW-01/IW-03 are fixed, add a validity regression that runs seed 1 with and without irrigation and fails closed when `irrigationYieldEffect <= 0` or when an irrigated field still receives a `BURST_PIPE` posting after a completed winterisation order. This converts "irrigation pays" from an assumption into a tested invariant.
