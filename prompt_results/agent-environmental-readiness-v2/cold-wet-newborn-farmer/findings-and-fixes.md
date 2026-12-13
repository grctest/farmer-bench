# Findings and fixes - cold-wet newborn

Severity-ranked against the current tree. Evidence class: **source-verified** unless
stated. Runtime was **not re-probed**: no dispatcher probe, test suite or model provider
was used. Fixed setup for any future runtime check: seed 1, current ruleset, opening
scenario, 365 days.

Counts: **Critical 0, High 2, Medium 1, Low 6.**

| Id | Severity | Summary |
|---|---|---|
| CN-01 | High | The brooder chore sets a temperature the brooder assessment calls cold |
| CN-02 | High | Cold-wet and creep losses ignore tracked newborn cohorts |
| CN-03 | Medium | Bedding dryness has four windows and the view ignores the year boundary |
| CN-04 | Low | A never-bedded herd is "wet" for cold-wet but exempt from winter shortfall |
| CN-05 | Low | Creep warmth is herd-wide with no capacity or operating cost |
| CN-06 | Low | Brooder/creep head fallback can be the whole herd |
| CN-07 | Low | Fallback schema lists a `manage_microclimate` tool that is not registered |
| CN-08 | Low | Missing weather fails open in `assessColdWetNewborn` |
| CN-09 | Low | Brooder temperature and creep warmth are not readable from status |

---

## CN-01 - The brooder chore sets a temperature the brooder assessment calls cold

- **Severity:** High
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`
  (`check_brooder`, 328-338) vs `src/farmbench/engine/livestock-ration.ts#assessBrooder`
  (662-690).
- **Why:** the chore writes `max(20, 33 - min(10, age))`; the assessment target is
  `max(24, 33 - floor(age/7) * 3)` with a cold threshold of target - 3. From age 4 through
  20 the chore's value is below the threshold (age 4: 29 vs 30; age 7: 26 vs 27; age 14:
  23 vs 24; age 20: 20 vs 21; age 21: 20 vs 21), so the husbandry action advertised to the
  agent raises mortality (2%) and costs health for most of the brooding period.
- **Exact fix:** derive the chore setpoint from the assessment target, e.g. export
  `assessBrooderTargetC(daysSinceBirth)` from `livestock-ration.ts` and use it in both
  places.
- **Positive regression scenario:** after `check_brooder` at every age 0..21,
  `assessBrooder` returns `BROODER_OK` - a table-driven unit test over both functions.
- **Negative regression scenario:** a manually set `brooderTempC` via `microclimate` is
  still assessed with the cold/hot bands unchanged, and non-poultry herds are unaffected.

## CN-02 - Cold-wet and creep losses ignore tracked newborn cohorts

- **Severity:** High
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (newborn gate
  197-199, creep gate 470-482, cohort head 145-155) vs
  `src/farmbench/engine/observe-alerts.ts` (1665-1695) and
  `src/farmbench/engine/observe-views.ts` (3595-3630).
- **Why:** the tick decides "newborn" from `calved || daysSinceBirth <= 7` and "creep due"
  from `calvedSwine || daysSinceBirth <= 21`, while the view and alert decide from
  `colostrum.newborns > 0`. A tracked cohort with no `daysSinceBirth` gets a high-severity
  cold-wet alert and a warmed-creep recommendation that the settlement path never honours -
  the protection tech tree is inert for exactly the cohorts it names.
- **Exact fix:** compute `newbornHead = newbornHeadFor(herd, 0)` once and gate cold-wet on
  `calved || daysSinceBirth <= 7 || newbornHead > 0`, and creep on
  `calvedSwine || (daysSinceBirth ?? 0) <= 21 || newbornHead > 0`.
- **Positive regression scenario:** a swine herd with `colostrum.newborns = 5` and no
  `daysSinceBirth`, cold-wet and no warmed creep, loses head on the next Night; with
  `creepZoneWarmed: true` it loses none.
- **Negative regression scenario:** a herd with no tracked newborns and no calving keeps
  the legacy dynamics (byte-identical state).

## CN-03 - Bedding dryness has four windows and the view ignores the year boundary

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-husbandry.ts#BEDDING_DRY_DAYS` (703) and
  `#beddingAgeDays` (794-803); `src/farmbench/engine/care.ts#beddingStalenessPenaltyPerDay`
  (467-473); `src/farmbench/engine/observe-alerts.ts` (1668-1671);
  `src/farmbench/engine/observe-views.ts` (3599-3607).
- **Why:** the same concept is measured four ways: the tick uses 7 days, care hardcodes 7,
  the newborn alert uses 2 days, and the view computes `clock.day - beddingDay` with no
  year index - across New Year the age is negative and stale bedding reads as dry.
- **Exact fix:** export one `dryBeddingWindowDays` and one year-aware `beddingAgeDays`, and
  call them from the view, the alert and the care penalty.
- **Positive regression scenario:** bedding set on day 360, observed on day 5, is reported stale (age 10) everywhere.
- **Negative regression scenario:** same-year behaviour is unchanged.

## CN-04 - A never-bedded herd is "wet" for cold-wet but exempt from winter shortfall

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-husbandry.ts#beddingDryFor` (785-791) vs
  `#winterBeddingShortfall` (810-827).
- **Why:** null age means "not dry" in the cold-wet path (worst case) and "exempt" in the
  winter-shortfall path (best case). An agent that never beds sees cold-wet risk but no
  winter bedding debit.
- **Exact fix:** treat null as stale in `winterBeddingShortfall` (or as unknown in both),
  since no bedding is not dry bedding.
- **Positive regression scenario:** a never-bedded ruminant in freezing weather gets the winter shortfall debit.
- **Negative regression scenario:** recently bedded herds are unaffected.

## CN-05 - Creep warmth is herd-wide with no capacity or operating cost

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#microclimateLivestock`
  (1190-1290); `src/farmbench/engine/livestock-ration.ts#assessCreepZone` (692-716).
- **Why:** `creepZoneWarmed` is a herd-level boolean with a one-time 2,000-cent change fee,
  no capacity and no per-cohort limit; one call protects every piglet on the farm forever,
  with no daily energy cost or power gate.
- **Exact fix:** charge a per-head or per-day warming cost through the ledger, or cap
  warmed head to the creep zone's capacity; zero the protection on a power outage.
- **Positive regression scenario:** warming a 5-head cohort costs 5 units; a 50-head cohort is refused or costs 50.
- **Negative regression scenario:** a cold creep zone keeps the current loss curve.

## CN-06 - Brooder/creep head fallback can be the whole herd

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-husbandry.ts` (462, 475) calling
  `newbornHeadFor(herd, herd.head)` (145-155).
- **Why:** with no tracked cohort the fallback is all head, so a cold brooder or chilled creep can kill a share of adult stock, not of chicks/piglets.
- **Exact fix:** fall back to the colostrum count or 1, never the whole herd.
- **Positive regression scenario:** a cold brooder with no tracked chicks loses at most one head.
- **Negative regression scenario:** tracked cohorts keep their exact loss.

## CN-07 - Fallback schema lists a `manage_microclimate` tool that is not registered

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/input-schema-fallbacks.json` (`manage_microclimate`
  with `brooderTempC`, `creepZoneWarmed`, `herdId`); no `manage_microclimate` exists in
  `src/` TypeScript, and `ENV_TOOL_NAME_ALIASES` does not map it.
- **Why:** the schema table advertises a tool an agent cannot call; the real path is
  `manage_livestock action=microclimate`. A model that reads the schema may emit an
  unknown tool name.
- **Exact fix:** remove the dead entry, or register an alias to `manage_livestock` and
  document it.
- **Positive regression scenario:** every tool name in the fallback table resolves to a registered tool or alias.
- **Negative regression scenario:** `manage_livestock action=microclimate` behaviour is unchanged.

## CN-08 - Missing weather fails open in `assessColdWetNewborn`

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn`
  (1287-1292).
- **Why:** `tMinC` defaults to `10` and `precipMm` to `0` when absent, so an unavailable
  weather read drives `coldFactor` and `rainFactor` to zero and reports low exposure
  instead of unknown. The alert call site omits weather when `todayWeather` is undefined.
- **Exact fix:** return an explicit `UNKNOWN_WEATHER` code (or keep the worst-case factor)
  when the temperature/rain inputs are missing, and make the alert say the read is
  unavailable.
- **Positive regression scenario:** a missing weather read produces an unknown-risk row, not `SHELTER_OK`.
- **Negative regression scenario:** a real 10 C dry day still returns the current low exposure.

## CN-09 - Brooder temperature and creep warmth are not readable from status

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/foundation.ts#herdStatus` (newborn block
  600-640); `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#microclimateLivestock`
  (1180-1200).
- **Why:** `brooderTempC` and `creepZoneWarmed` are persisted and paid for, but `get_herd_status`
  does not publish them, and the `microclimate` action has no read-only branch - calling it
  without a change argument returns `VALIDATION_ERROR`. The agent cannot verify the
  protection it owns.
- **Exact fix:** add both fields (and `ventilationAirflowHours`, `predatorProofed`) to the
  newborn/thermal block of `get_herd_status`, and let the microclimate action return current
  settings when no change argument is supplied.
- **Positive regression scenario:** after warming a creep zone, `get_herd_status` shows `creepZoneWarmed: true` without another paid call.
- **Negative regression scenario:** setting a value still charges the same fee and persists the same fields.

---

## Verified-correct (not re-reported)

- The three assessment symbols exist and are wired into head loss and health on the
  `daysSinceBirth`/`calved` path.
- `microclimate` is a real paid mutation for brooder, creep, predator proofing and airflow.
- `bodyConditionScore` and `nextBcsHistory` provide an observable condition record.
