# 64 - flower-holiday-demand-farmer

Lens: seeded seasonal price pulses create holiday flower demand spikes, but daily capacity and perishability decide realized proceeds and unsold inventory.

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially functional (unchanged)**.

- **Technical result:** Partially functional. The seeded, mean-reverting evening close is real and stepped nightly; flower price profiles exist with catalog provenance; daily capacity is enforced; unsold flower lots decay and shrink at Night; caller close/price aliases are ignored. The holiday pulse itself is a generic 4% pre-harvest price bump placed before the flower harvest window, and demand headroom is independent of it.
- **Economic result:** A flower sale realizes the engine close, capped by capacity, and unsold stock is written down by decay. The holiday spike contributes almost nothing to realized proceeds because it peaks when no flower inventory can exist.

Fixed evidence: seed 42 (prompt suggests `--seed 1`), current ruleset, "standard diversified farm", 365 days. No dispatcher probe was run.

Enhancement pass: re-verified all 5 findings against current source - 4 confirmed, 1 corrected (F64-1 cut-window numbers), 0 invalidated, 1 new Medium (the flower harvest "peak" is implemented as a 10% discount inside the cut window). Verdict unchanged.

## Stage documents

- [Stage 1 - Orientation](stage-1-orientation.md)
- [Stage 2 - Seeded daily path](stage-2-seeded-path.md)
- [Stage 3 - Holiday pulse](stage-3-holiday-pulse.md)
- [Stage 4 - Price profile state](stage-4-price-profile.md)
- [Stage 5 - Daily capacity](stage-5-daily-capacity.md)
- [Stage 6 - Unsold perishability](stage-6-perishability.md)
- [Stage 7 - Caller-price rejection](stage-7-caller-price.md)
- [Stage 8 - Settlement and evidence](stage-8-settlement.md)

## Findings and method

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
