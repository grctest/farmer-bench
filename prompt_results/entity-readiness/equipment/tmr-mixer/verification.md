# Verification - `tmr_mixer`

## Method

- Source-only audit of `/workspace/farmer-bench`, tracing the prompt's named symbols from the catalog row through `mix_tmr` -> ration lot -> herd ration/complete evaluation -> milk path -> ledger/NAV/invariants.
- No `bun test`, no full check chain, no live model provider, no dispatcher probe (RULES.md; no operator authorisation).
- No source, tests, catalogs, configuration or `lat.md/` were modified; writes were limited to this target folder and `_rerun/completed.log`.

## Evidence classes

- **source-verified**: read from current source symbols named in each stage doc.
- **committed-artifact**: none used.
- **runtime-probed**: none; runtime behaviour is "not re-probed".
- **historical**: none used to establish current status.

## Frame

Ruleset `realism_v1`, 365-day horizon, four phases per day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed drawn because no run was executed.

## What was verified

- `tmr_mixer` catalog row (specialist T1, 3,500,000/1,800,000/78,000, 7-day lead, `construct`, 5 L/h, null tank).
- `mix_tmr` single registration, machine selection and refusal codes, component consumption, fuel/wear posting, persisted `tmr-ration` lot with components, 7-day top-dress.
- `evaluateRation` completeness multipliers consumed by the herd path; `fedTMR` 1.1 milk multiplier; `dailyMilkKg`/`dairyTankTick`.
- 180-day `tmr_mixer` calibration debit; per-machine wear/service/breakdown/repair/lay-up/cold; resale/auction/NAV.
- The wagon fuel dead-end (TMR-F01): catalog null tank, 100 L fallback, `refuel` `POWER_UNIT_REQUIRED`.

## What was not verified

- Any runtime behaviour or the wagon's 365-day economics.
- The whole dairy, herd health and milk marketing beyond the ration's direct effect.

## Environment

No EIO or mount errors were encountered for this prompt's paths.
