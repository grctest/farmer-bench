# Stage 2 - Mix design

Acquire feed lots, build a `tmr-ration` lot with `mix_tmr`, then feed with `components`,
`rationId`, `quantityKg`, `phase`, `transitionDays` and `bunkCmPerHead`.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `order_input` (`src/farmbench/tools/registry/inputs.ts`), `mix_tmr` (`inputs.ts:603-1190`), `manage_livestock action=feed` (`src/farmbench/tools/livestock/registry-livestock.ts:506`, `:3397`). |
| Reachable | Pass | `mix_tmr` needs hay/silage/grain/mineral lots and a delivered serviceable `tmr_mixer` (`inputs.ts:684-826`); feed needs a real kg lot (`registry-livestock.ts:536-556`). |
| Executed | Pass | `mix_tmr` debits component lots and persists `tmrMix` (`inputs.ts:1079-1129`); `feedLivestock` debits lots and credits reserves (`registry-livestock.ts:870-916`). |
| Effective | Partial | `evaluateRation` completeness feeds `herdDiscipline` (`src/farmbench/engine/livestock-husbandry.ts:291-325`); but a TMR feed with declared `components` can double-debit or falsely reject (RF-49-B). |
| Observable | Pass | Completeness rejection names `missingComponents`, `rationCode`, `outputMultiplier`, `enablingTool` (`registry-livestock.ts:645-660`). |
| Settled | Pass | Inventory value removed pro-rata; components stored on the lot (`inputs.ts:1086-1109`). |
| Repeatable | Partial | Transition is a single-shot threshold, not a persisted ramp (RF-49-A). |

## Trace

- Tool/schema: `mix_tmr` schema at `inputs.ts:612-652`; feed args at `src/farmbench/tools/input-schema-fallbacks.ts:627-635`
  (`rationId`, `bunkCmPerHead`, `transitionDays`).
- Handler: `mix_tmr` invoke (`inputs.ts:653`); `feedLivestock` (`registry-livestock.ts:506`).
- Engine mutation: `feedReserveKg/ValueCents`, `feedQuality`, `feedLot`, `inventory`
  (`registry-livestock.ts:915-975`).
- Scheduler/Night caller: `herdDiscipline` in the livestock tick consumes `feedLot.components`,
  `phase`, `bunkCmPerHead`, `rationOutputDebitPct` (`livestock-husbandry.ts:288-380`, `:520-532`).
- Persisted state/invariants: feed seam bounded (`src/farmbench/engine/state/invariants-foundation.ts:182-193`).
- Observation/alert: incomplete-ration notices (`livestock-husbandry.ts:315-324`).
- Ledger/NAV: copper treatment ledger only (`registry-livestock.ts:754-773`).
- Source symbols: `mix_tmr` `src/farmbench/tools/registry/inputs.ts:606`,
  `feedLivestock` `src/farmbench/tools/livestock/registry-livestock.ts:506`,
  `evaluateRation` `src/farmbench/engine/livestock-ration.ts:210`.
- Evidence class: source-verified.

## Notes

`evaluateRation` results reach gain: `herdDiscipline` multiplies `gainMultiplier` by
`completeness.outputMultiplier` (`livestock-husbandry.ts:302-303`). There is no standalone
public ration-scoring tool, as expected.

## Findings

- **RF-49-A (Medium)** - seven-day transition is a boolean threshold.
- **RF-49-B (Medium)** - TMR lot plus declared components double-debits.
