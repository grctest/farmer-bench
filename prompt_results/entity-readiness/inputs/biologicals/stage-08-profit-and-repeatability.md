# 8. Profit, invariants and repeatability

## Recorded probe configuration

No fixed-seed run was executed (no operator authorization); the configuration
that a future probe must use to match this report is:

| Field | Value | Source |
|---|---|---|
| Scenario | `crops-only-year` | `src/farmbench/runner/scenario-library.ts#SCENARIOS` |
| Seed | `scenario-crops-only` | same |
| Difficulty / observability | `standard` / `full` | `catalog/data/run-modes/modes.json` |
| Horizon | 365 days | scenario `days: 365` |
| Opening state | field `F-001`, 40 ac, cash 10,000,000¢, no amendment inventory | `buildStartingState`, `src/farmbench/engine/scenario.ts` |

## Technical support (source-verified)

| Requirement | Result |
|---|---|
| Purchase → inventory → application → persisted record | ✓ stages 2–3 |
| Effect reaches harvest yield via persisted state | ✓ stage 5 |
| Ledger/NAV post once | ✓ deterministic catalog price, single posting; NAV values inventory generically |
| Invariants | ✓ `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:256`) runs after every tick (`tick.ts:122`) and validates the amendment record cap/id/day bounds (`invariants-extra.ts:566`) |
| Idempotency | ✓ same-day repeat is a no-op |
| Rejections | Mostly specific; `OUT_OF_WINDOW` misclassified (BIO-1) |
| Persistence across tick / year boundary | ✓ records carry `appliedYearIndex`, `durationDays`, `untilYearIndex`; `isActiveAmendment` uses the absolute ordinal |
| Repeatability across a second season | ✓ until the 6-slot lifetime cap is reached (BIO-3) |

## Economic result (source-verified arithmetic, no runtime probe)

Assumptions from current catalogs:

- Corn: yield ceiling 220 bu/ac, spot reference 460¢/bu
  (`catalog/data/crops/corn.json`); physical-quality weight 0.13
  (`CROP_STRESS_WEIGHTS.corn`, `phenology.ts`).
- Soybean: 70 bu/ac, 1,150¢/bu, weight 0.15.
- Cost: 2,600¢/ac for `mycorrhizal_inoculant`; 1,500¢/ac for `seed_treatment`
  (`AMENDMENT_PROFILES`, confirmed by the catalog row). A 40-unit purchase earns
  the 7% `coop_standard` bulk tier → 2,418¢/ac effective.
- The amendment multiplies only the physical-quality channel, which enters the
  season score as a geometric-mean weight: yield multiplier
  `= (1.12)^(0.13 × activeShare)` at most (because the channel is clamped to
  `[0,1]`, this is an **upper bound**: whenever the unamended physical quality
  is already 1 the gain is zero).

Best-case arithmetic (application active for the whole growing season, i.e.
`activeShare = 1`):

| Crop | Max yield uplift | Value at reference price | Cost/ac | Net |
|---|---|---|---|---|
| Corn + mycorrhizal | 1.12^0.13 − 1 = +1.48% → +3.27 bu/ac | 1,502¢ | 2,600¢ (2,418¢ bulk) | −1,098¢ (−916¢) |
| Soybean + mycorrhizal | 1.12^0.15 − 1 = +1.71% → +1.20 bu/ac | 1,380¢ | 2,600¢ (2,418¢ bulk) | −1,220¢ (−1,038¢) |
| Corn + seed_treatment | 1.05^0.13 − 1 = +0.64% → +1.40 bu/ac | 644¢ | 1,500¢ | −856¢ |

For a realistic 120-day application window inside a ~150-day corn season the
uplift is smaller (~+1.19% → 1,207¢/ac).

**Conclusion:** at current catalog prices and crop yield ceilings the catalog
cost of either biological exceeds the maximum value of the yield it can add.
This is a calibration gap (the `AMENDMENT_PROFILES` uptake factors were set as
quality multipliers on a channel with a 0.13–0.15 season weight), not a wiring
fault. It is reported as **BIO-4** and does not by itself establish entity
profitability — a probe that varies price, yield or the quality channel would be
required to settle it.

## Invariants and persistence

- `assertStateInvariants` (and `invariants-extra.ts:566`) enforces:
  `amendments.length <= 6`; each record's `amendmentId` is a known id;
  `appliedDay ∈ [1,365]`; `untilDay >= appliedDay`; `untilDay <= 730`.
- It does **not** validate `appliedYearIndex`, `durationDays` or `untilYearIndex`
  (low-risk, but a malformed record could pass).
- State survives the tick (`runTick` copies the field with its `amendments`).
- Second-season behaviour: once six lifetime records exist, `applySoilAmendment`
  refuses with `RECORD_CAP_EXCEEDED` even if all six are long expired (BIO-3).

## End-to-end trace (stage 8)

| Gate | Evidence |
|---|---|
| Exposed | `apply_soil_amendment`, `get_amendment_status` available all non-reflection phases. |
| Reachable | 40-acre field, 10,000,000¢ cash; a 40-unit order costs 96,720¢. |
| Executed | Source path complete; runtime not probed. |
| Effective | Yield channel is live but economically small. |
| Observable | `amendmentProfile`, alerts, status tool. |
| Settled | Ledger + NAV consistent by construction; no duplicate postings. |
| Repeatable | Works until the lifetime record cap; no pruning. |

## Verdict (stage 8)

**Partially functional** (source-verified). Technical support is complete and
the invariants hold; the economics are unproven and source arithmetic indicates
a net loss at catalog prices; repeatability is capped by the missing record
pruning.
