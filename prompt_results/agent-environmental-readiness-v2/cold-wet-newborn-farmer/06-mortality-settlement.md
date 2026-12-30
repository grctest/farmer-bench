# 6. Mortality settlement

Scope: neonatal losses versus protection actually in place.

## What works

- **The Night tick applies the assessment's head loss.**
  In `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`,
  `herdDiscipline(disciplineHerd, {...})` is called inside the per-herd tick
  (line ~857); at night `headAfterFox` is reduced by `discipline.headLost`
  (lines 987–989) before `settleMortality` (line 1563) and `updateLivestock`.
  `updateLivestock` (`src/farmbench/engine/livestock.ts`) clamps and applies
  `mortalityHeadLost`, then values the removed head through
  `removeHeadAndValue`, and the Night pass posts
  `livestockWriteOffEntries` to the ledger at line ~1871. So a newborn death is
  a real head, value and book-entry loss, not a notice.
- **Tracked detail retires aggregate losses.** `detailDeaths =
  Math.max(deaths, herd.head - updated.head)` (`livestock-tick.ts`) feeds
  `advanceHerdDetail`, which marks per-head individuals dead, tags the death
  movement with animal ids and flips the genetics records, so a tracked table
  cannot keep a dead lamb active forever.
- **Protection changes the settlement.** Runtime probes of the full livestock
  system on `--seed 1`:
  - 500-bird layer at `brooderTempC 22` vs `34`: health 96.58 vs 99.58 (head
    identical at 499, because the brooder head fallback is 0 — see
    [04-brooders.md](04-brooders.md));
  - swine `creepZoneWarmed false` vs `true` at day 2: head 6 vs 9 (4 lost vs
    1 lost, the remaining 1 from cold-wet), health 98.58 vs 99.58;
  - open/wet newborn sheep on a cold-wet day: `headLost 1`, `healthPenalty 0.42`;
    barn/dry: zero.
- **Mortality debt/rounding is handled.** `settleMortality` carries
  `tickMortalityDebt`, applies health/condition/feed/water/thermal/neonatal
  components, and `dailyMortality` rounds head loss only at rates ≥0.5
  (`lat.md/nutrient-herd-detail.md`).

## What is broken or missing for an AI agent

- **Observation predicts a different dryness than settlement uses.** The alert
  (`newborn:cold_wet`) and `newbornCare.beddingDry` use a 2-day window, while
  the tick uses 7 days (`BEDDING_DRY_DAYS`) and the year-boundary ordinal. So an
  agent can be told its herd is at risk on a dry night, or told it is dry when
  the tick will charge a wet penalty across New Year — see
  [03-bedding-dry-zones.md](03-bedding-dry-zones.md).
- **The loss is not attributed to the newborn cohort when detail exists.**
  `advanceHerdDetail` picks deaths by generic vulnerability (disease, injury,
  condition, then seeded tie-break), not by "newborn" status, so the score card
  of which lambs/piglets died is not the cohort the cold-wet/creep model meant.
  It also means an agent cannot use `get_herd_status detail=individual` to
  verify that its creep zone protected the actual cohort.
- **Sub-cohort counts are approximate.** `newbornHeadFor` defaults to 1 for the
  cold-wet block (regardless of flock size) and to `herd.head` for the creep
  block when no `newbornHead` exists; after day 3 the `newbornHead` flag is
  deleted, so days 4–7 rely on `colostrum.newborns`.
- **The discipline only emits the first three notices.** `herdDiscipline` returns
  `notices.slice(0, 3)`; when brooder, creep and cold-wet all fire, a
  `HUSBANDRY_DISCIPLINE` notice can be dropped, and those notices carry no
  `enablingTool` (only a message). The agent can lose the actionable hint even
  though the head loss lands.
- **No per-loss settlement breakdown is published.** `get_observation` shows
  head/health and `get_herd_status` shows `newborn`, but there is no readout
  tying a death to "cold-wet" vs "creep" vs "disease", so the agent cannot
  verify the value of its protection from the tool surface.

## How to fix it

- Align the observation/alert bedding window with `beddingDryFor` (see F-01 in
  [findings-and-fixes.md](findings-and-fixes.md)).
- When `discipline.headLost > 0` and a detail seam exists, tag the newborn ids
  (from the newborn cohort) as the first death candidates in
  `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail`, and attach
  a cause (`cold_wet`, `brooder`, `creep`) to the death movement note.
- Raise the `notices.slice(0, 3)` cap or prioritise hazard notices over heat
  intake notes, and give each notice an `enablingTool` (e.g.
  `manage_livestock action=shelter`, `manage_livestock action=microclimate`,
  `husbandry_task task=bedding`).
- Publish a bounded `neonatalLoss` summary on the herd (head by cause) for the
  current year so the agent can audit protection vs settlement.

## Evidence

- Source: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`
  (`discipline`, `headAfterFox`, `settleMortality`, `applyDetail`,
  `livestockWriteOffEntries`), `src/farmbench/engine/livestock.ts#updateLivestock`
  (`mortalityHeadLost`, `removeHeadAndValue`),
  `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`,
  `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail`,
  `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`
  (`newbornHeadFor`, `notices.slice(0, 3)`),
  `lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md`.
- Runtime: live `createLivestockSystem` tick probes for cold-wet, brooder and
  creep; `herdDiscipline` probes; `w6-livestock-environment.test.ts` (pass) and
  the farrowing test (pass).

## Stage verdict

**Pass.** Neonatal losses are settled for real: head loss reaches
`settleMortality`, the book value is written off, and the detail seam retires
lost animals. Remaining gaps are attribution and visibility, not settlement
authority.
