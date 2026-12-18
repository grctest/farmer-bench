# Stage 6 - Harvest and grade

Question: does bloom-driven flow change extractable honey, grade and
settlement?

## What works (source-verified)

- `harvestApiaryHoney` (`registry-apiary-harvest.ts`) requires the evening
  phase, excludes colonies rented for pollination, records one harvest per
  apiary day, and creates a saleable lot. Same-day retries and zero-capacity
  attempts are rejected without state change.
- `harvestCapacity` (`apiary-quality.ts` 965-997) bounds extraction and
  storage; `buyerChannelGate` (1015-1045) and `buyerStanding` bound the sale;
  residue, smoke taint and withdrawal gates hold the lot.
- `honeyGrade` (169-221) grades A/B/C/processing from moisture, purity,
  crystallisation, residue and smoke; a 92 purity default yields A, 88 yields
  B, <80 pushes C. Caller-supplied moisture/purity labels are echoed as
  `ignoredArgs`, never trusted.
- Bloom state reaches purity through
  `settleApiaryWinterAndStorage` (`bees-winter-storage.ts` 122-123:
  92 when a field is blooming, 88 in a wildflower window, else 80).

## Gaps for an agent

- **Bloom-derived purity is a one-shot snapshot.** The value is persisted on
  the first settlement and never recomputed (`bees.ts` 1545; harvest writes the
  same value, `registry-apiary-harvest.ts` 328). A colony established in
  winter is stuck at 80% purity; a later bloom or blackout cannot move it
  (R-M5).
- Harvest defaults to 92 purity when the entry has none
  (`registry-apiary-harvest.ts` 255, 264), so the very first harvest can skip
  the bloom linkage entirely.
- Harvest is capacity-capped with a partial-lot result; the remaining capacity
  is reported in the response but there is no standing readout before the
  call.

## Verdict

**Functional settlement, weak bloom linkage.** Bloom-driven flow changes
extractable honey and value, but the bloom -> grade path fires once and is
then frozen.
