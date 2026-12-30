# 04 — Timing alignment

Stage goal: the rental window (`startDay`..`endDay`) actually overlaps the crop's flowering
(`stageForGdd` / flowering stage), and the agent can tell whether they overlap.

## Source-verified mechanics

- `stageForGdd(gdd, target)` (`src/farmbench/engine/phenology.ts:538`) returns stages from
  `STAGE_GDD_FRACTIONS` (`phenology.ts:183`): `flowering` is `[0.5, 0.7)` of `gddTarget`,
  `grain_fill` is `[0.7, 0.95)`, `mature` is `≥ 0.95`.
- Offers are projected onto exactly that band: `startOffset` targets 50% GDD and `endOffset`
  targets 70% GDD (`registry-apiary-contracts.ts`).
- During a tick the apiary system builds `floweringFieldIds` (`bees.ts:~1198`) from stands where
  `stand.stage === 'flowering'` or `stageForGdd(gddAccrued, gddTarget) === 'flowering'`.
  On the settled night, `contractsWithOverlap` (`bees.ts:1665`) increments
  `bloomOverlapDays` and `standFloweringDays` by `1 / PHASES_PER_DAY` for each phase inside
  `[startDay, endDay]` where the target field's stand is flowering.
- The settlement additionally requires `(contract.bloomOverlapDays ?? 0) > 0` to count a
  colony as delivered (`bees.ts:1857`).

## What works

- Timing alignment is checked against **actual** flowering at settlement, not against the offer
  label. `pollinationDeliveredRiskFactor` (`bees.ts:523`) uses
  `bloomOverlapDays / standFloweringDays` to price partial overlap (full overlap → 1.0, none → 0).
- Probe: the aligned contract recorded `bloomOverlapDays: 15` and
  `standFloweringDays: 15` over an 91–109 window, i.e. 100% overlap.
- Probe: a contract accepted from the day-1 projection had `bloomOverlapDays: 0` because the
  stand bloomed outside the projected window (days ~90–110 vs window 182–254) → settled booking-only.
- `get_field_status` surfaces `stage` and, at bloom, `pollinationFactor`, `hivesEffective`,
  and `pollinationDeficit` so the agent can see the alignment gap.

## What is broken or missing

- **Mutable window identity.** The window moves as GDD accrues; accepted contracts freeze the
  day window at acceptance. An agent must re-read offers until `startDay` is near and accept
  before `startDay`. There is no explicit "window may still move, re-check" advisory.
- **Projection uses current-day GDD.** (See 02.) Early offers can be far from real bloom, so
  an agent that accepts as soon as it sees an offer may lock a misaligned window (the day-1
  probe accepted 182–254 and delivered 0 overlap).
- **Flowering detection edge.** `bees.ts` and offer generation use `stageForGdd` directly,
  not `stageForStandGdd`, so a stand held in `vegetative` by vernalization (no shipped
  pollination crop today) or a repeat-cut flower stand past 70% GDD could be labeled
  flowering when `stand.stage` says otherwise. Low blast radius given the shipped crops.

## Fixes

- Publish a "re-check offers before bloom" advisory on the offer/observation when the window
  is still projected.
- Use `stageForStandGdd` in `bees.ts#floweringFieldIds` and `registry-apiary-contracts.ts`
  offer classification so the offer/settlement view agrees with the agronomy's `stand.stage`.

## Evidence

- `source-verified`: `phenology.ts#stageForGdd` / `STAGE_GDD_FRACTIONS`,
  `bees.ts` overlap accrual (lines 1665–1710) and delivered filter (1840–1860).
- `runtime-probed`: aligned overlap 15/15; day-1 misaligned overlap 0.
