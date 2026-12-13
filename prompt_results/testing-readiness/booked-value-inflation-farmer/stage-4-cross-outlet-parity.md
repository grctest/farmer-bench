# Stage 4 - cross-outlet parity

Scenario: the same graded lot is settled through spot, direct and elevator.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/marketing-channels.md#Direct channels` - "standing is applied once
  and the reader does not receive a second reputation multiplier."
- `lat.md/scoring.md#Settlement trust boundaries` - V6 prices come from
  persisted state.

## Source chain

| Outlet | Grade | Price | Standing |
|---|---|---|---|
| spot (`markets.ts#spotQuoteForLot`, 852) | `effectiveGradeForLot` | market quote | `counterpartyScore` -> `reputationPriceMultiplier` once inside `settledLotPriceCents` |
| direct (`market-channels.ts:1189-1221`) | `directSaleEffectiveGrade` | `directSalePriceCents` (channel premium x standing) | standing applied in the channel price; `counterpartyScore` deliberately **not** passed |
| elevator (`logistics.ts:1738-1811`) | `effectiveGradeForLot` + bin mixing + inspection | `settledLotPriceCents` | `counterpartyScore` inside `settledLotPriceCents` **and then** `applyReputationTermsToSettlement` at line 1808 |
| specialty (`markets-specialty.ts:1275-1417`) | lot grade (+ caller `contaminated`) | `settledLotPriceCents` | `counterpartyScore` once, then IP premium |

`applyReputationTermsToSettlement`
(`src/farmbench/engine/elevator.ts:1312`) multiplies by
`reputationTermsMultiplier` (`src/farmbench/engine/reputation.ts:115`), a
different curve from `reputationPriceMultiplier` (line 109). At standing 100 the
elevator applies `1.05 x 1.1 = 1.155`; spot applies `1.05`; direct scales by
`standing/100`. At standing 0 the elevator applies `0.95 x 0.9 = 0.855` while
spot applies `0.95`.

The elevator's own exactly-once guard (`elevatorSettlementWithReputation`,
lines 1325-1351) rejects a caller-supplied multiplier, but the tool path does not
use that guard: it applies the two engine multipliers sequentially.

## Observed outcome (from source)

- Same lot, same grade, same standing: the elevator pays a different price than
  spot/direct because standing is composed twice.
- No caller mark enters any outlet; every grade is state-derived.

## Classification

Booked/grade authority is consistent. **Standing composition differs** - see
finding F2.
