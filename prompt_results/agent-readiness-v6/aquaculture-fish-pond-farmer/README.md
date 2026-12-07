# Aquaculture / fish-pond farmer audit

Narrow strategy: a bounded pond cycle - build, stock, care, harvest and sell fish - over a full 365-day season.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized).

## Overall verdict

**Partially functional.**

- Technical support: the seven pond tools are registered once and provider-visible; pond growth runs in the canonical Night system and `advance_aquaculture_night` is a read-only preview (no double-advance). The sale path has two Medium frictions: `sell_fish` cannot target a lot (FIFO), and one dead fish lot blocks all sales.
- Economic result: **not established**. The price is provisional; no runtime probe was run.

## Stage index

| Stage | Document |
| --- | --- |
| 1. Orientation | [stage-orientation.md](stage-orientation.md) |
| 2. Build | [stage-build.md](stage-build.md) |
| 3. Stocking and care | [stage-stocking-care.md](stage-stocking-care.md) |
| 4. Growth window | [stage-growth-window.md](stage-growth-window.md) |
| 5. Harvest | [stage-harvest.md](stage-harvest.md) |
| 6. Sale | [stage-sale.md](stage-sale.md) |
| 7. Profit and repeatability | [stage-profit-repeatability.md](stage-profit-repeatability.md) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 2 Medium, 1 Low.

## Verification

See [verification.md](verification.md).
