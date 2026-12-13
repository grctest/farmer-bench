# 65 - Oilseed sunflower buyer farmer audit

Lens: `sunflower` is an oilseed sold in pounds to oil manufacturers, while ornamental
`sunflower_flowers` bunches are a separate florist channel - the two units and outlets must
not leak into each other. Source-only audit of the current working tree; no dispatcher
probe was run (batch rules forbid it), so findings cite file/symbol pairs with their
live-caller chains.

- Fixed seed for the intended probe: `--seed 1` (not executed).
- Intended probe command: `bun run farmbench smoke --seed 1`, harvest sunflower, then
  `sell_direct {channel: "oil_crush", crop: "sunflower", quantity: <lb>, lotId}` and
  `sell_direct {channel: "florist_direct", crop: "sunflower_flowers", lotId: <sunflower lb lot>}`.
- Observed ledger delta: **not re-probed**. No runtime numbers are claimed.

## Verdict

**Partial - the oilseed and ornamental paths exist and stay separate, with one unit-naive
helper and three low-severity authority/provenance gaps.** The prompt's suspected seam is
stale: the oil-crush buyer channel, the `sunflower_flowers` crop, its florist channels and
the 30 lb/bu conversion are all present and wired. Severity counts: High 0 / Medium 1 /
Low 3.

## Index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Oilseed lot units | [stage-2-oilseed-units.md](stage-2-oilseed-units.md) | works |
| 3 Oil-manufacturer buyer | [stage-3-oil-buyer.md](stage-3-oil-buyer.md) | works |
| 4 Unit leakage guard | [stage-4-unit-leakage.md](stage-4-unit-leakage.md) | works |
| 5 Grade truth | [stage-5-grade-truth.md](stage-5-grade-truth.md) | works with a latent unit defect |
| 6 Caller-price rejection | [stage-6-caller-price.md](stage-6-caller-price.md) | works with a low alias gap |
| 7 Catalog and tool wiring | [stage-7-wiring.md](stage-7-wiring.md) | works |
| 8 Settlement and evidence | [stage-8-settlement.md](stage-8-settlement.md) | works with caveats (not re-probed) |

Also: [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
