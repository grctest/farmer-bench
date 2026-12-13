# Cold-wet-newborn farmer - agentic readiness audit (v2)

Lens: cold, wet weather and neonatal losses - how rain, cold and dry bedding decide newborn
survival, and how brooders and creep zones protect young stock over a 365-day season.
Workspace: `/workspace/farmer-bench`, current tree. Prompt:
`prompts/environmental-prompts/24-cold-wet-newborn-farmer.md`.

Evidence discipline: source-only audit. No app run, dispatcher probe, test suite or live
model provider was used. Claims are source-verified (`file#symbol`) or
committed-artifact; runtime behaviour is **not re-probed**.

## Overall verdict

**Partial.** The protection tech tree exists and is wired: `assessColdWetNewborn`,
`assessBrooder` and `assessCreepZone` are pure, bounded assessments; `herdDiscipline`
consumes them in the Night tick and applies health, output and head-loss consequences;
brooder/creep warmth are persisted herd fields set by a paid action; and cold-wet alerts
name `manage_livestock`.

The loop still has two High defects and several readout inconsistencies:

- the paid `check_brooder` chore sets a temperature the assessment calls cold for most of
  the brooding period, so the advertised husbandry action raises mortality;
- cold-wet and creep losses are gated on `daysSinceBirth`/`calved`, so tracked newborn
  cohorts (colostrum head) get alerts the settlement never honours;
- bedding dryness is measured with 7-day, 7-day, 2-day and year-unaware windows;
- a never-bedded herd is "wet" for cold-wet but exempt from the winter bedding debit;
- brooder/creep current settings are not readable, and the fallback schema lists a
  `manage_microclimate` tool that is not registered.

- Technical result: assessments and settlement are live for the daysSinceBirth path;
  tracked-cohort protection is inert; the brooder chore is self-defeating.
- Economic result: neonatal loss is priced (2% brooder, 25% creep, cold-wet loss share)
  and protection costs 2,000-5,000 cents per change, so the trade-off exists; the defects
  distort it. Profitability is not established.
- Runtime result: **not re-probed**.

## Stage documents

| Stage | Document | Short result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Exposure readable; brooder/creep settings not |
| 2 Cold-wet assessment | [stage-2-cold-wet-assessment.md](stage-2-cold-wet-assessment.md) | Real bounded risk math; fail-open weather defaults |
| 3 Bedding and dry zones | [stage-3-bedding.md](stage-3-bedding.md) | Mutates risk; four disagreeing windows |
| 4 Brooders | [stage-4-brooders.md](stage-4-brooders.md) | Assessment live; chore setpoint contradicts it |
| 5 Creep zones | [stage-5-creep-zones.md](stage-5-creep-zones.md) | Warmed creep prevents loss; tracked cohorts ignored |
| 6 Mortality settlement | [stage-6-mortality.md](stage-6-mortality.md) | Losses settle on the daysSinceBirth path only |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Real loss and cost; net payoff not demonstrated |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - Critical 0, High 2, Medium 1,
Low 6.

## Primary evidence

- `src/farmbench/engine/livestock-ration.ts` - `assessColdWetNewborn`, `assessBrooder`,
  `assessCreepZone`.
- `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`, `#newbornHeadFor`,
  `#beddingDryFor`, `#beddingAgeDays`, `#winterBeddingShortfall`.
- `src/farmbench/engine/livestock-tick.ts` - husbandry wiring, `adjustedHealthPct`,
  head-loss application.
- `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (`check_brooder`).
- `src/farmbench/engine/livestock-depth.ts#bodyConditionScore`, `#nextBcsHistory`.
- `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP` (legacy constant),
  `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`,
  `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`.
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (microclimate),
  `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts`,
  `src/farmbench/tools/input-schema-fallbacks.ts`.
