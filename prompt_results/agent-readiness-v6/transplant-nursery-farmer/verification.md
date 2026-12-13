# Verification - transplant-nursery-farmer

## Fixed setup

Seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon
365 days. **Runtime not re-probed** (no dispatcher probe authorized). No test suite or
full check chain was run, per the batch rules.

## Verified (source-verified)

- One `raise_transplants` and one `plant_transplants` registration
  (`crop-animal-expansion.ts:845,883`).
- Bounded batches with unique `TRANS-<year>-<seq>` ids, cell and batch caps, cash
  gate, structure/crop gates (`transplants.ts#raiseTransplants`).
- Batch consumed into a real planting work order or queued with
  `enablingTool: get_action_capacity`; rollback on failure; restore on abandonment
  (`#useTransplantBatch`; `scheduler/index.ts:147,2380`; `carry-over.ts:792`).
- Batch health exists and is updated at Night; it multiplies stand population at
  completion; frost stand failure applies its own risk
  (`advanceTransplantNight`, `crop-completion.ts:920-935`, `water-rights.ts:1293`).
- Alerts publish readiness, expiry and health with enabling tools
  (`transplantAlerts`; `manage_greenhouse status`).
- A zero-health batch is still plantable (F102-02).
- No nursery enterprise margin exists (grep) and no fixed-seed run exists.

## Not verified

- Any runtime outcome or profitability (not re-probed).
- Whether plugs pay for themselves over two cycles under a fixed seed.
- Exact stand-population arithmetic in a live crop completion.
- Year-boundary behavior of batches and reservations in a live run.

## Queries used

- `grep` for `TRANSPLANT_CROPS`, `raiseTransplants`, `useTransplantBatch`,
  `transplantAlerts`, `advanceTransplantNight`, `transplantHealthPopulationFactor`,
  `transplantWeatherFactor` and their callers.
- `grep transplantHealthPct|transplantHealthFactor|transplantBonusPct|establishmentBonusPct`
  across `src/farmbench`.
- `grep frostStandFailed|failedStandRisk` across `src/farmbench`.
- `grep restoreTransplantBatchAfterAbandonedPlanting` call sites.
- Direct reads of `transplants.ts`, `crop-completion.ts:890-1010`,
  `crop-zone-commit.ts:810-850`, `registry/crop-animal-expansion.ts:835-1035`.

## Environment

Workspace `/workspace/farmer-bench` was fully readable; no EIO was encountered.
`lat search` returned no results in this environment, so direct reads and `grep` were
used.

## Evidence summary

The plug lifecycle is implemented end-to-end (raise, reserve, plant, restore, health,
alerts, stand effect). F102-01 is resolved; the remaining gap is the zero-health
planting guard and the absence of fixed-seed economics.
