# Findings and fixes

Ranked. Evidence classes: source-verified unless stated. Runtime was not re-probed.

## F106-01 — Medium — Standard perennial fruit blocks cannot bear inside a 365-day horizon

- Severity: Medium (partial mechanic / structural impossibility for this narrow strategy).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`bearingAgeYears` apple 4, grape/peach 3, cherry 5, strawberry 1 at lines 93-162); gate `perennial-blocks.ts:864` (`NOT_BEARING`); warning already emitted at `src/farmbench/engine/observe-alerts.ts:1017-1031` and `src/farmbench/tools/registry/perennial-blocks.ts:541-570`.
- Why: A newly planted orchard block needs 3-5 years to bear. With a 365-day horizon, no standard apple/grape/peach/cherry block can produce fruit for the pollination contract, so the orchard half of this strategy is unreachable from a fresh start. Strawberry (1 year) is the only provisional exception. The code itself warns the block "cannot repay within the 365-day horizon".
- Exact fix: Provide a bearing orchard in an opening scenario/catalog (e.g. a mature-block parcel with `establishedYearIndex` back-dated) so the 365-day persona has a bearing block; or add an explicit one-season "provisional" fruiting allowance gated to the benchmark horizon. Keep `NOT_BEARING` for normal play.
- Positive regression: seed 42, standard diversified farm opening with a mature apple block → a pollination contract delivers and the fruit lot grades within the year.
- Negative regression: a freshly planted apple block in the same opening remains `NOT_BEARING` and cannot accept a pollination offer.

## F106-02 — Medium — Bloom-spray breach docks the apiary fee but never the fruit grade

- Severity: Medium (partial mechanic: advertised grade consequence missing).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/apiary-gates.ts#contractSprayEvidence` / `contractBloomSpray`; `src/farmbench/engine/apiary-quality.ts#beekeeperFallout`; settlement `src/farmbench/engine/bees.ts:1609-1662`; harvest `src/farmbench/engine/crop-completion-harvest.ts:1198-1217`.
- Why: `contractBloomSpray` correctly detects a spray during the rental window from persisted work orders. `beekeeperFallout` applies a 25% fee dock and a 12-point standing hit, and spray drift applies colony health loss. But the graded fruit lot's `pollinationFactor` at harvest reads only hive coverage and forage weather; it never reads `bloomSpray`/`bloomSprayBreach`. The documented "changes the fruit grade" consequence is therefore absent: a breach is priced only on the apiary side.
- Exact fix: In `crop-completion-harvest.ts`, derive the same `contractBloomSpray` evidence for the field and multiply `harvestPollination` (or the graded-lot quality) by a bounded breach penalty when an uncoordinated bloom spray occurred while hives were placed; expose the factor on the lot's quality history. Prefer passing a structured `bloomSprayBreach` flag into `canonicalPollinationFactor` rather than duplicating work-order logic.
- Positive regression: spray at bloom with rented hives and no pollinator notice → graded lot pollination factor is lowered versus an unsprayed control.
- Negative regression: coordinated spray (pollinator notice active) → no grade dock, only the normal fee path.
