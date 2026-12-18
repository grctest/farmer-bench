# Stage 4 - Brooders

Re-audit: static source read, no runtime probe.

## What works (source-verified)

- `src/farmbench/engine/livestock-ration.ts#assessBrooder` (lines 650-678)
  targets `max(24, 33 - floor(ageDays/7)*3)` C and returns `BROODER_COLD`
  (2% mortality, 3 health) below target-3, `BROODER_HOT` (0.8%, 2 health) above
  target+4, else OK.
- It is applied in the Night husbandry pass for broiler/layer herds up to 21
  days old, converting the mortality rate into head lost plus a notice
  (`src/farmbench/engine/livestock-husbandry.ts` lines 442-459).
- Brooder temperature is a persisted herd field, settable through
  `manage_livestock action=microclimate` (3,000 cents on change) and validated
  to 20-45 C (`registry-livestock-husbandry.ts` lines 1193-1238;
  `src/farmbench/engine/state/invariants-foundation.ts` lines 261-264).
- Aggregate brooder losses are now attributed to individual animals by risk
  order in the detail tick (`src/farmbench/engine/livestock-detail-tick.ts`
  lines 407-467), so a per-head table is retired consistently
  (`src/farmbench/engine/livestock-tick.ts` lines 1850-1854).

## Gaps for an agent

- **The paid `check_brooder` chore sets a temperature that `assessBrooder`
  rates cold from day 4** (High - N2): the chore writes
  `max(20, 33 - min(10, ageDays))` (1 C/day,
  `src/farmbench/engine/species-husbandry.ts` lines 332-341) while the target
  falls 3 C/week. Day 4: 29 vs cold threshold 30; day 7: 26 vs 27; day 14-20:
  23 vs 24. The reading is also below the species band's 24 C floor from day
  10, so the Night pass charges a health point too (lines 53-57, 980-986).
- Brooder temperature has two fields with two validation ranges, and only the
  advisory `speciesDetail` copy expires after 7 days; the herd field that drives
  mortality is never cleared (`species-husbandry.ts` lines 970-986 vs
  `herd-state.ts` lines 86, 333; `invariants-extra.ts` lines 640-643)
  (Medium - N6).
- Brooder state is not published in the herd observation; only
  `manage_livestock action=inspect` shows it, and no next action or alert tells
  the agent the brooder is off target (Medium - N7).
- The target curve and thresholds are engine-internal, not in
  `get_livestock_guide` (Medium - M3).
- A `brooder` housing kind exists with a welfare default but seeds no brooder
  temperature (`src/farmbench/engine/housing.ts` lines 253-268).

## Verdict

**Functional but hazardous.** Brooder temperature really drives poultry losses,
yet the one chore advertised to fix it drives it wrong, and the agent cannot
see the current value in the observation.
