# Hay-windrow-weather farmer — audit index

Lens: rain, humidity and heat during cutting and curing drive windrow drying, bale moisture, storage spoilage and wet-bale combustion, over a season through the public tool surface.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; claims are `source-verified` (file:line) or `committed-artifact`.

## Overall verdict: Partially functional

Cut moisture is weather-derived, the Night pass really cures windrows and spoils stored lots, the bale gate refuses wet hay and respects capacity while minting a provenance lot, and combustion loss is capped. The gaps are that no cut-timing/curing counterfactual exists (only a sale-price proxy lens), one product branch is unreachable, and cut-day rain is not cured.

- Technical result: the forage stream is real and settles feed, inventory and losses.
- Economic result: spoilage, combustion and emergency feed post real cash/loss; the season-level delta was not re-probed.

## Enhancement pass (enh-006)

Verdict: **Partially functional -> Partially functional** (unchanged). All four
findings were re-derived in current source and hold. Two new Low findings were
added: Night spoilage pro-rates the inventory lot value with no ledger loss
posting (unlike combustion), and no `forageAlerts` entry carries an
`enablingTool`. Counts: 4 confirmed, 0 corrected, 0 invalidated, 2 new. Runtime
not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Cut window](stage-2-cut-window.md)
3. [Night cure](stage-3-night-cure.md)
4. [Baling gate](stage-4-baling-gate.md)
5. [Outcome](stage-5-outcome.md)

Findings: [findings-and-fixes.md](findings-and-fixes.md). Evidence: [verification.md](verification.md).

Design docs: `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/environmental-systems.md`.
