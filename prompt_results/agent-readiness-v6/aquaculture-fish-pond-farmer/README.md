# Aquaculture / fish-pond farmer audit

Narrow strategy: a bounded pond cycle - build, stock, care, harvest and sell fish - over a full 365-day season.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized).

## Overall verdict

**Partially functional.**

Verdict: original **Partially functional** -> enhanced **Partially functional** (unchanged).

- Technical support: the seven pond tools are registered once and provider-visible; pond growth runs in the canonical Night system and `advance_aquaculture_night` is a read-only preview (no double-advance). The sale path has one Medium friction (`sell_fish` cannot target a lot, FIFO), a new Medium C-grade dead-end (NEW-01), and a latent Low dead-lot guard (F14-07).
- Economic result: **not established**. The price is provisional; no runtime probe was run.

### Enhancement pass

Re-verified against current source: original 3 findings -> 2 confirmed, 1 corrected (F14-07 Medium -> Low), 0 invalidated, 3 new (NEW-01 Medium, NEW-02 Medium, NEW-03 Low). The sale path's C-grade dead-end and the stale stocking coordinates after harvest are the material additions. Runtime not re-probed (seed 42, current ruleset, standard diversified farm, 365 days).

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

See [findings-and-fixes.md](findings-and-fixes.md): enhanced counts 3 Medium, 3 Low (original 2 Medium, 1 Low).

## Verification

See [verification.md](verification.md).
