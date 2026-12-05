# Stage 3 — Spot checks

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation / alert | Ledger / NAV / invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `get_fsa_payment` with `programId=arc_plc` publishes `acreageSpotCheck` (`finance.ts:1604`); code `ACREAGE_SPOT_CHECK_FAILED` / `ACREAGE_REPORT_MISSING` (`1579-1612`) | Read phase `*` | `fsaPaymentReadout` computes `verification` only when filed ≠ null (`fsa.ts:97-104`); without explicit `spotCheck:true`, missing report still returns `OK` code with 0 payment (`fsa.ts:130-135`) | Variance reason string on failure | — | source-verified | Partial |
| Executed (math) | — | — | `acreageSpotCheck` (`programs.ts:1580-1628`): `variancePct = round(|filed−planted|/planted*10000)/100`, pass ≤5 (`FSA_ACREAGE_SPOT_TOLERANCE_PCT:855`); over ⇒ `FILED_EXCEEDS_PLANTED`, under ⇒ `PLANTED_ACRES_MISMATCH`; planted ≤0 ⇒ fail, `variancePct` hardcoded 100 (`1593-1603`) | Night notice `NOTICE-FSA-SPOTCHECK-<crop>-<year>` code `ACREAGE_SPOT_CHECK_FAILED` (`1453-1462`) | Payment withheld (no posting) | source-verified | Pass (math) |
| Effective (evidence) | — | — | `fsaPlantedAcresForCrop` precedence standing → field_history (whole `field.acres` if any entry matches crop+year) → base_acres fallback `state.programs.baseAcres[crop]` with **raw** crop param (`programs.ts:1051-1078`) | `plantedSource` published | Harvested acres pass via history (by design, comment 1047-1049) | source-verified | Partial: standing ignores planting year; history is any-entry/whole-field |
| Effective (wheat) | `get_fsa_payment crop=winter_wheat` | — | Readout first applies `marketCrop` ⇒ `wheat` (`fsa.ts:65`), then election lookup `arc_plc:*:wheat`, base `baseAcres[wheat]`, APH `aph[wheat]` — opening state keys are `winter_wheat` (`scenario.ts:792-793`) ⇒ election null, base 0, payment 0. Night uses raw election crop `winter_wheat` ⇒ base 4 works, but direct filing stored key `wheat` (`marketCrop` in finance handler) ⇒ `filedAcreageFor(...,winter_wheat)` null ⇒ silent skip | Preview and Night disagree in both directions depending on filing route | — | source-verified | **Fail for winter_wheat** (91-A02) |
| Observable | Zero planted evidence at Night: `if (!(evidence.acres > 0)) continue;` (`programs.ts:1441-1442`) — **no notice** | — | Readout instead returns verification fail `PLANTED_ACRES_MISMATCH` (if filed) | Agent is told by readout, silence at settlement | — | source-verified | Partial (91-A10) |
| Settled | Payment-day gate inside `postFsaArcPlc` day 215 (`programs.ts:1441-1464`), called from `settlementSweepsNight` (`finance/lending-night.ts:142`) via finance-system Night chain (`finance-system.ts:197`) | — | Identical `acreageSpotCheck`+evidence helper as readout (except crop normalization above) | Withheld-payment notice names evidence source | No cash posting on fail | source-verified | Pass for corn/soybean |

## Trace

Filing (stage 02) → `fsaPlantedAcresForCrop` (standing/history/base) → `acreageSpotCheck` symmetric 5% → Night withhold-or-pay. Leased acres count if a field stands/has history; lease-only with base acres passes on fallback; lease-only without base acres (0) can never pass and Night says nothing. Tolerance rounding is to 2dp of percent (e.g. 5.004% → 5.00 passes — source arithmetic).

Findings: 91-A02, 91-A10.
