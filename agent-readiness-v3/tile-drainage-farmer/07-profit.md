# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward drainage and punish neglect through workable
days and yield, or is drainage cosmetic?

## Intended behavior (lat.md)

NAV is the source of truth for farm value; holdings and forced-liquidation bases are always
computed [[lat.md/scoring.md#NAV and outcomes]]. Drainage capital and its ledger postings feed
NAV through the same fold as any asset [[lat.md/finance.md#Ledger]]. The reference 365-day
scripted result is evidence, not a profitability claim, and a profitability floor is not yet
enforced because realized yields and fixed costs still need calibration
[[lat.md/validity-evidence.md#Baselines]].

## What works now

- Installation is NAV-neutral in the probe: cash falls `3,800,000c` but `structures` rises by the
  same amount; opening NAV `26,586,000c` is unchanged immediately after `install_tile`. The
  ledger stays balanced and the invariant gate holds across the run.
- Full-season probes (seed `1`, 365 advanced days via `end_phase`/`end_day`) completed cleanly
  with no errors and produced `outcome:'completed'`:
  - Control (no tile): `profitCents = -5,407,987`, terminal cash `4,593,345c`.
  - Tile installed on F-001: `profitCents = -9,207,987`, terminal cash `793,345c`.
  - The difference is **exactly `3,800,000c`**, the installation cost. In a season where the
    persona does no cropping work, drainage produces no benefit at all — only cost.

## What is broken / missing now

- **Drainage is not self-rewarding (D-07).** The only live cash effect of the persona's core
  actions is cost (install `3.8M`, blowout repair `0.304M`, infrastructure repairs). Yield and
  trafficability benefits exist (Stage 6) but require an active cropping operation to be
  realized, and even then the waterlogging factor's relief is capped and small for degraded tile.
- **Neglect is only weakly punished.** A blowout is probabilistic and event-driven; without a
  storm the whole season can pass with zero blowouts (the 20-day probe saw none). When a blowout
  does occur, the auto-created repair order stays `proposed` (D-04) unless manually activated,
  so the "punish neglect" mechanic is invisible unless the agent watches notices.
- The repo-wide open item stands: no profitability floor, fixed-cost/yield calibration pending
  [[lat.md/agent-readiness.md#Final remediation pass]]. This audit does not close it; it records
  that the drainage branch inherits it.
- `waterwaySedimentLossKgHa`, `waterwayAnnualMaintenanceCents`, `tileAnnualMaintenanceCents` are
  dead (D-05), so the recurring cost/erosion side of drainage never enters profit or NAV at all.

## Exact fixes

1. Close the loop that makes drainage pay: wire `dailyTileDrainageMm` into soil water and keep the
   `drainedWaterloggingFactor` → `physicalQuality` → yield → sale path, then add a calibrated
   scenario where a wet spring makes a tiled field plantable days earlier and measurably
   out-yields the control. Ground the calibration in external data per
   [[lat.md/validity-evidence.md#Baselines]] rather than an arbitrary constant.
2. Make neglect costly and visible: auto-queue/auto-bind blowout repair (D-04), charge the
   waterway sediment and annual maintenance helpers (D-05), and surface a drainage P&L line in
   `get_profit_levers`/`buildObservation` so the agent can attribute cost vs benefit.
3. Add a regression that runs two seed-1 seasons (tiled vs control) with an identical crop plan
   and asserts the tiled run has more workable days and higher net NAV under a wet regime; keep it
   as a non-scoring diagnostic until the profitability floor is agreed.

See [D-01, D-04, D-05, D-07](findings-and-fixes.md).
