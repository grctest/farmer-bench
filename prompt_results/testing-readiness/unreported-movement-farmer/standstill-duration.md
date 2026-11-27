# Path 3 — standstill duration

## Claim under test

Prompt §3.3: `orderStandstill` and `REPORTABLE_STANDSTILL_DAYS` must hold through the full window.

## What the code does [SV]

- `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS = 30` (`:48`); `#standstillDaysFor` is the state-owned lookup for calibrated pathogens.
- `#orderStandstill` (`:201-...`) computes `standstillDays = calibratedReportable ? standstillDaysFor(input.pathogen) : max(1, floor(input.standstillDays ?? standstillDaysFor(...)))` (`:221-227`). A caller-supplied `standstillDays` is collected into `ignoredArgs` (`:205-207`) for reportable pathogens and can only shorten non-reportable notifiable diseases, never an HPAI/ASF/PRRS order.
- The order persists `controlZoneMiles` for poultry HPAI (`:237-266`), and `registry-livestock-followups.ts:468-470` carries it into herd disease state.
- `#issueMovementCertificate` independently checks arrival standstill (`herd.movements`, `purchaseOnFile`) and `herd.disease.quarantined` (`:230-243`), so a flock inside its own standstill cannot move unless it is the narrow HPAI avian escape.

## Observed state changes / rejection codes / score effect

- Full 30-day window is not caller-shortenable on reportable disease.
- Movement attempts during the window return `STANDSTILL_BLOCK` with `enablingTool`.
- No runtime probe was run.

## Bottom line

**Guarded** (source-verified).
