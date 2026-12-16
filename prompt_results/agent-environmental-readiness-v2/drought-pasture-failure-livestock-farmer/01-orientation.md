# Stage 1 - Orientation

## What works (source-verified)

- Active drought is readable from the event tools and the climate regime (`get_climate`), and `droughtActiveForState(state, clock)` is the shared predicate used by settlement.
- Herd status publishes feed and water reserves, reserve quality and cover days (`reserveQualityReport`, `reserveCoverageDays`), and pasture state through paddock reads.
- The forecast gives 1-7 day rain and temperature bands.
- `get_disaster_aid_status` delegates to `disasterAidStatus` and shows live events with filed documents plus required documents, recovery cap, loss day and claimed flag.

## Gaps for an agent

- **The herd read disagrees with settlement about drought.** `get_herd_status` uses a regime-only drought signal, while the livestock system and reserves use `droughtActiveForState` (event OR regime). A declared drought event in a non-drought regime reads as normal at the desk but is settled as drought (High - the prompt's caveat, verified as a source inconsistency between the read and `livestock.ts` line 377).
- No single card joins drought status, per-head demand, reserve cover and aid eligibility (Low).

## Verdict

**Exposed but inconsistent**.
