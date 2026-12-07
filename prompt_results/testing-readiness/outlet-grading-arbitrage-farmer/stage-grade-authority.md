# Stage: one grade authority

The same persisted lot must grade identically at every outlet before
channel-specific docks. Docs: `lat.md/crop-operations.md#Quality grading`,
`lat.md/flowers.md#Markets and settlement`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `settledLotPriceCents` exported (`src/farmbench/engine/market-sale-paths.ts:474`) |
| Reachable | pass | called by spot (`markets-tool-sell-spot.ts:607`), direct (`market-channels.ts:1100`) and others |
| Executed | pass | grade resolution + `cropQualityRefusal` inside the helper (`market-sale-paths.ts:505-549`) |
| Effective | pass | one `GRADE_DISCOUNTS` table (`src/farmbench/engine/grade-discounts.ts:21`) aliased as `CANONICAL_GRADE_DISCOUNTS` (`:82`) |
| Observable/recoverable | pass | resolved grade returned in `SettledLotPrice` (`market-sale-paths.ts:450-460`) |
| Settled/durable | pass | persisted lot quality overrides caller labels (`:505-548`) |
| Repeatable/economical | pass | `worstGrade` picks the most-discounted source (`grade-discounts.ts:91-104`) |

## Per-stage trace

- Grade sources: lot grade/DON/germination/bruise/moisture (`market-sale-paths.ts:481-520`).
- Refusal matrix: DON ≥ reject → sample; malting < 95% germ → feed; bruise caps;
  severe moisture → sample (`:509-520`).
- Discount table: `gradeDiscountRate` reads the single table (`:380-382`).
- Multiplier table is derived from the same table (`:725-733`).
- No outlet owns a private copy; elevator and market-sale-paths forward the
  canonical binding (`grade-discounts.ts:1-9`).

## Evidence class

source-verified. Runtime "not re-probed".
