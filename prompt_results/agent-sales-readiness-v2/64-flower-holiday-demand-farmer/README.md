# 64 - Flower holiday demand farmer audit

Lens: seeded seasonal price pulses create holiday flower demand spikes, while daily
capacity and perishability decide realized proceeds and unsold inventory. Source-only
audit of the current working tree; no dispatcher probe was run (batch rules forbid it),
so findings cite file/symbol pairs with their live-caller chains.

- Fixed seed for the intended probe: `--seed 1` (not executed).
- Intended probe command: `bun run farmbench smoke --seed 1`, then `get_market_prices`,
  `sell_direct {channel: "florist_direct", crop: "cut_flowers", quantity: <peak>}` into the
  day-45 window and again after the window, holding the unsold lot and re-reading inventory.
- Observed ledger delta: **not re-probed**. No runtime numbers are claimed.

## Verdict

**Partial - the mechanism is real but the "holiday" pulse is generic and weak.** Flower
price profiles now exist (the prompt's suspected seam is stale), the seeded path is
deterministic and mean-reverting, capacity is enforced, and unsold bunches really decay and
write down. Remaining defects are the pulse being the shared +4% pre-harvest premium with
no flower-specific holiday event, the peak days existing only as code literals with
low-confidence provenance, and a bid tool that refuses flower crops. Severity counts:
High 0 / Medium 2 / Low 2.

## Index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Seeded daily path | [stage-2-seeded-path.md](stage-2-seeded-path.md) | works |
| 3 Holiday pulse | [stage-3-holiday-pulse.md](stage-3-holiday-pulse.md) | advisory-only (generic 4% pulse) |
| 4 Price profile state | [stage-4-price-profile.md](stage-4-price-profile.md) | works with provenance caveat |
| 5 Daily capacity | [stage-5-capacity.md](stage-5-capacity.md) | works |
| 6 Unsold perishability | [stage-6-perishability.md](stage-6-perishability.md) | works |
| 7 Caller-price rejection | [stage-7-caller-price.md](stage-7-caller-price.md) | works |
| 8 Settlement and evidence | [stage-8-settlement.md](stage-8-settlement.md) | works with caveats (not re-probed) |

Also: [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
