# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in
cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- Stone dockage reduces bushels sold → lower crop revenue at settlement.
- Rock damage posts `repairs`/`cash` and reduces machine resale/NAV through `withRecomputedResale`; downtime blocks the machine.
- These are deterministic per seed, and the harvest summary records the settled quantity and costs.
- No committed `--seed 1` artifact isolates a stony harvest; no targeted probe was run here.

## Verdict

**Not cosmetic.** Source-verified cash and NAV effects. Evidence gap: no artifact for the stony/uncaught vs. clean comparison, and the posted repair is not the documented constant (F1).

## Evidence

Source-verified: `engine/crop-completion-harvest.ts#postHarvestLedger`,
`engine/harvest.ts#applyHarvestDowntime`.
Committed-artifact: `lat.md/crop-operations.md` "Harvest losses and field
history", `lat.md/machinery-labor.md` "Machinery wear". Runtime-probed: none.
