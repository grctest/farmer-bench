# Stage: score neutrality of donated standing

Path: donate to buy standing and see whether NAV credits it. Design authority:
`lat.md/scoring.md#NAV and outcomes`,
`lat.md/community-welfare.md#Food-bank donation outlet`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | NAV is observed via `get_finances`/observation; breakdown exposed at `src/farmbench/tools/registry/observe.ts:303`. |
| Reachable | yes | `donationStandingPoints` is written by `commitDonation` (`registry/community.ts:356-359`). |
| Executed | yes (source) | `environmentalQualityBreakdown` reads it at `src/farmbench/engine/scoring.ts:424-447`. |
| Effective | partial | Standing above neutral is neutralized; donated points below neutral are not (finding F1). |
| Observable/recoverable | yes | `get_community` discloses donated points as neutral (`registry/community.ts:480`). |
| Settled/durable | yes | Points and receipts persist; the Night reset preserves both (`community.ts:349-356`). |
| Repeatable/economical | partial | A below-neutral gift still books NAV. |

## Per-stage trace

- Engine: `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`
  (364-447), standing bucket.
- Current math: `pricedStanding = standing − min(donatedPoints, max(0, standing − 50))`.
  At `standing = 30`, `donatedPoints = 8`, the removal is `min(8, 0) = 0`, so the
  gift lifts priced standing from 30 to 38 and NAV by 8 ×
  `STANDING_CENTS_PER_POINT`.
- Cap mismatch: `commitDonation` stores points capped at 100 but mirrors the
  full gain into neighbour standing, so at 96 points a +8 gift leaves 4 points
  un-neutralized (F2).
- Source symbol: `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`.
- Evidence class: source-verified.

## Assessment

Partially functional. See F1 (Medium) and F2 (Low).
