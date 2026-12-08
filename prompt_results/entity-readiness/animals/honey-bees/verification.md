# Verification - honey bees

## Method

Source-first audit of the current tree. Verified in this session:

- `buyLivestock` rejects `bees` with `USE_APIARY_TOOL` and points at `manage_bees action=establish`.
- `src/farmbench/catalog/data/apiary/apiary.json`: max 30 colonies, 25,000c hive value, population 20,000, health 80, mite 0.1, nectar 60-240 at 0.08 kg/day, mite growth 0.001, mortality 0.0005, winter feed 15 kg, treatment day 42, withdrawal 14 days.
- Varroa peak day 190 and brood spread constants (`src/farmbench/engine/apiary-quality.ts`); `WINTER_RISK_MITE_THRESHOLD`, starvation penalty/grace, pollination sensitivity table, settlement risk factors (`src/farmbench/engine/bees.ts`).
- `honeyTradeBlocked` shared by honey outlets; evening-phase harvest; `splitGate`; `NON_ANIMAL_LIVESTOCK_PRODUCTS`; `APIARY_CHORE_PHASE_CAP`.
- Scoring sums colony `valueCents`.

## Not verified

- Exact honey-grade thresholds (HB-F02) and pollination weights (HB-F03).
- Any runtime or economic outcome (no probe).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited and nothing was inferred from unreadable files.

## Enhancement pass

Re-verified in current source this pass:

- HB-F01 (corrected): `APIARY_CHORE_PHASE_CAP = 8` (`apiary-gates.ts:31`); per-colony counter and once-per-phase overtime `registry-livestock-bees.ts:63-166`; `apiaryChoreOvertimeCost`/`apiaryChoreOvertimeOnceKey` `apiary-quality.ts:1035-1047`; 30-colony cap `apiary.json:8`.
- HB-F02 (invalidated): moisture/purity thresholds `apiary-quality.ts:151-159`; multipliers `:164-169`; smoke onset `:51` and downgrade `:160-163`; consumed `registry-apiary-harvest.ts:258`, `registry-livestock-sales.ts:199`.
- HB-F03 (invalidated): sensitivity bands `bees.ts:603-609`; crop map `:626-647`; potato catalog row `src/farmbench/catalog/data/crops/potato.json:71` (`pollination_effect: null`).

Grep/read queries used (repository-wide): `APIARY_CHORE_PHASE_CAP|POLLINATION_EFFECT_SENSITIVITY`, `honeyGrade\(|honeyGradeFromHiveState\(|apiaryStorageQuality\(`, `honeyTradeBlocked`, `pollination_effect`, plus direct reads of `apiary.json`, `apiary-gates.ts`, `apiary-quality.ts`, `bees.ts`, `registry-livestock-bees.ts`, `registry-apiary-harvest.ts`, `potato.json`.

Could not re-verify: any runtime apiary outcome, overwintering result or profitability - no dispatcher probe is authorised; runtime not re-probed.

Evidence-class summary for the enhancement pass: source-verified for all finding dispositions; no committed-artifact or runtime-probed evidence was added.
