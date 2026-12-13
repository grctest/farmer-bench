# Prevented planting indemnity farmer audit

Lens: APH yield history, premium subsidy shares and prevented-planting notice and dedupe
rules settle a single honest indemnity after a weather-caused planting failure. Source-only
audit of the current working tree; no dispatcher probe was run (batch rules forbid it), so
findings cite file/symbol pairs with their live-caller chains.

- Fixed seed for the intended probe: `--seed 1` (not executed).
- Intended probe command: `bun run farmbench smoke --seed 1`, then `enroll_insurance`,
  `get_insurance_status`, `file_acreage_report`, an eligible active weather event,
  `claim_prevented_planting`, and a Night settlement, replaying the claim.
- Observed ledger delta: **not re-probed**. No runtime numbers are claimed.

## Verdict

**Fail - not agent-ready.** The APH average, subsidy split, dedupe and Night settlement are
real, but the prevented-planting gate blocks a claim farm-wide as soon as any acre of the
crop is planted or harvested, which makes the indemnity unreachable in an ordinary year.
Severity counts: High 1 / Medium 3 / Low 2.

## Index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | advisory-only (APH history not exposed) |
| 2 APH authority | [stage-2-aph.md](stage-2-aph.md) | works with a short-history gap |
| 3 Premium split | [stage-3-premium-split.md](stage-3-premium-split.md) | works with a dead duplicate |
| 4 Dedupe | [stage-4-dedupe.md](stage-4-dedupe.md) | works |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | dead end (farm-wide planted gate) |

Also: [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
