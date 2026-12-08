# 59 - The florist-direct-bunch farmer

Lens: standing-priced florist direct channel, bunch capacity, accepted grades, bunching labour and
caller-price rejection.

## Verdict

**Partially functional -> Partially functional (unchanged after re-verification).**

- Technical support: **substantial**. `florist_direct` and `flower_cull` channels exist with bunch
  units and accepted grades, and `sell_direct` enforces grade, capacity, standing, labour and cash.
  Several seams are still wrong: delivery standing can be credited on-time after a miss, capacity
  is counted per crop instead of per channel, and two flower grade resolvers disagree.
- Economic result: **the real path can pay a standing-scaled premium net of labour**, but the only
  committed 365-day evidence for this prompt is an explicitly marked **priced proxy**, not the
  bunch sale (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1551-1558`).

### Enhancement pass

Counts: **6 confirmed / 1 corrected / 0 invalidated / 1 new** (7 original findings re-derived from
current source; no runtime probe). F59-01 was downgraded to Medium: the outcome also reads past-due
bookings, but Night deletes the booking and clears the miss marker after charging the penalty, and
the sale then overwrites the delivery-standing component with a blended score. NEW-01 records that
`settle_florist_demand` is a second florist outlet that skips accepted grades, daily capacity,
bunching labour and standing. `get_market_channels` now exists (`src/farmbench/tools/registry/quotes.ts:274-345`),
so the Stage 1/7 "no channel read tool" claims were corrected. See [[findings-and-fixes.md]] and
[[verification.md]].

## Premise corrections

The prompt says the catalog has no florist channel, no bunch unit and no ornamental crop id. Current
source disagrees: `src/farmbench/catalog/data/markets/markets.json:101-132` defines `florist_direct`
and `flower_cull` with `capacity_unit: "bunch"`, `accepted_grades: ["florist_a","florist_b","florist_c"]`
and `["cull"]`, and crop ids `cut_flowers`/`sunflower_flowers`. `FLOWER_SALE_UNIT = 'bunch'` and the
`FLOWER_GRADES` ladder live in `src/farmbench/engine/flower-contract.ts:25-38`. Those are recorded
as stale premises, not as code defects.

## Files

- [[stage-01-orientation.md]]
- [[stage-02-accepted-grades.md]]
- [[stage-03-standing-premium.md]]
- [[stage-04-daily-capacity.md]]
- [[stage-05-bunching-labour.md]]
- [[stage-06-standing-feedback.md]]
- [[stage-07-catalog-tool-wiring.md]]
- [[stage-08-settlement-evidence.md]]
- [[findings-and-fixes.md]]
- [[verification.md]]
