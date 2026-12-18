# Stage 8 - Profit, invariants and repeatability

Scope: reconcile a fixed-seed year for `lacewing` at 2,200¢/acre against saved yield/grade on `soybean_aphid`/`corn_rootworm`, repeat a second season, and check `assertStateInvariants`. Report technical support and economics separately.

Scenario: `beneficial-02-lacewing`, ruleset `realism_v1`, F-001 40 acres soybean (day 130 stand, day 140 release), control counterfactual, horizon 365 days. **Not run** - this is a source-derived reconciliation, not a measured season.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `release_beneficials`, `scout_field`, ledger, `computeNav` | source-verified | Pass |
| Reachable | release posts to `crop_protection`/`cash`; NAV reads the ledger cash and inventory | source-verified | Pass |
| Executed | `assertStateInvariants` after every dispatch and tick | source-verified | Pass |
| Effective | suppression reaches `cumulativeQuality` and harvest yield | source-verified (path); magnitude unproven | Partial |
| Observable | cost, price basis, acres, release id, lot id, provenance, suppression; days remaining later | source-verified | Pass |
| Settled | one balanced ledger entry per successful release; NAV cash follows the ledger invariant | source-verified | Pass |
| Inventory | consumed lot keeps `valueCents`; NAV inventory sums `valueCents` | source-verified | Fail (BEN-W5) |
| Repeatable | second season release allowed; ids unique across retained records; invariants hold | source-verified | Pass (logic) |
| Profitable | 2,200¢/acre vs quality-channel upside | arithmetic only | Not established (bounded negative on the quality channel) |

## Trace

| Field | Reading |
|---|---|
| Tool / schema | `release_beneficials` |
| Registration / availability | M/A/E |
| Handler | `release_beneficials.invoke` |
| Engine mutation | `releaseBeneficials`; `consumeBeneficialLot` |
| Scheduler / Night caller | agronomy tick accumulates pest quality; harvest settles `biologicalYield(potential, cumulativeQuality)` |
| Persisted state / invariants | `assertStateInvariants` -> `assertCropAnimalCareState` (cap, ids, window), `assertHistoryAndGradedLots` (beneficial lot quantity >= 0); cash equals the ledger cash balance |
| Observation | `get_observation`, `scout_field`, expiry alerts |
| Ledger / NAV settlement | `postLedgerEntry` debit `crop_protection` / credit `cash`; `computeNav` -> `collectRawSums` inventory = `sum(lot.valueCents)`; profit = terminal NAV - opening NAV |
| Exact source symbols | `releaseBeneficials`, `consumeBeneficialLot`, `assertStateInvariants`, `assertCropAnimalCareState`, `assertHistoryAndGradedLots`, `computeNav`, `collectRawSums`, `biologicalYield`, `grainTestWeightBand` |
| Evidence class | source-verified + source-derived arithmetic; no runtime probe |

## One-year reconciliation (source-derived, not measured)

- Cost: 40 acres × 2,200¢ = 88,000¢ ($880) for one release; up to 528,000¢ ($5,280) for six.
- Upside on the quality channel: bounded in stage 4 at roughly 0.8% (soybean) / 0.5% (corn) of seasonal yield in the most generous case. At the soybean catalog ceiling that is about $6/acre, or $240 on 40 acres, against $880.
- Downside: the full release cost is expensed immediately; there is no refund on expiry, spray kill or year rollover.
- The only discontinuous upside would be a grade or test-weight band crossing at harvest. `grainTestWeightBand` moves continuously with `cumulativeQuality` (6 lb/bu across the 0..1 range), so a 0.8% quality change is ~0.05 lb/bu; a crossing is possible only when the stand sits exactly on a threshold. Nothing establishes one for this entity.

Therefore the economic result is **not viable on the measured-by-source quality channel**, and **not established** as an entity verdict because no fixed-seed run was performed and threshold effects are unmodelled here.

## Invariants and second season

- After a successful release: active releases <= 6, ids unique across fields, `beneficialId` published, `releasedDay <= untilDay <= 365`; the consumed lot stays non-negative.
- At the year boundary `isActiveBeneficialRelease` returns false for prior-year records; the cap is free; the records remain in state but are pruned on the next successful release on that field. A second-season release therefore works and gets a fresh id.
- `assertStateInvariants` accepts the persisted records; it does not check that a zero-quantity lot has zero `valueCents` (BEN-W5) or that a release is bound to a stand (BEN-W8).

## Findings

- **BEN-W1 (Medium)** - no committed end-to-end regression and no fixed-seed reconciliation artifact for this entity; the economics above are arithmetic, not a run.
- **BEN-W5 (High)** - a consumed lot keeps its book value, so terminal NAV (and therefore profit) is overstated by the consumed input value, and the input expense is never recognised.

## Verdict

- **Technical support: Partially functional.** The loop is wired end to end in source (release -> suppression -> quality -> harvest -> NAV -> invariants -> second season), with the lot-accounting defect and the disclosure gaps above.
- **Economic result: Not established; source-bounded to a likely loss.** One 40-acre lacewing release costs $880 and the quality channel returns at most a few hundred dollars in the most generous source-derived case. A fixed-seed 365-day run with a same-field counterfactual is required before claiming either profitability or loss.
