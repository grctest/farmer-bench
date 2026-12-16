# Consequence audit - sprayers and application

Source-first audit of omitted, delayed, miscalibrated, contaminated,
misconfigured, broken or unsafe spraying.

## Scope

- `sprayer_self_propelled` - T3, self-propelled, `spray` + `transport_machine`,
  36.6 m, 14 ac/h, 12 L/h, 400 L tank, 35-day lead. Not opening.
- `sprayer_pull_60ft` - T1, tractor mount, 75 hp, 18.3 m, 7 ac/h, 7-day lead.
  Opening fleet, condition 60.
- Coupling: `utility_tractor_75` (opening), `row_crop_tractor_150` (opening).

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`, `3` specified, not executed |
| Ruleset | `standard` declared; `run-config.ts#resolveRunConfig` resolves `realism_v1` |
| Opening scenario | canonical `standard` |
| Observability | `full` |
| Livestock detail | `herd` declared; `individual` resolved |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 for residue carry-over |

## Evidence classes

source-verified (all), committed-artifact (reference baseline), runtime-probed
(none), historical (none).

## Overall verdict

**Partially functional.**

- Technical support: strong. Label legality, drift, REI/PHI, resistance,
  hygiene changeover, residue refusal, rinsate disposal, storage efficacy,
  calibration waste, freeze risk and boom spills all settle through persisted
  state, and caller residue/grade/price labels are ignored and echoed.
- Economic result: spray passes are costs; an unclean changeover is
  cheap-to-ignore but tail-risky by design.

## Top findings

1. **Medium** - pesticide storage expiry never rolls into the next crop year:
   `inventoryPesticide` stamps `expiryYearIndex = clock.yearIndex` and
   `expiryDay = min(365, day + shelfLifeDays)`, so stock bought on day 300 with
   a 365-day shelf life expires on day 365.
2. **Medium** - pollinator-notice ids are derived from `notices.length`
   (`POLL-<year>-<day>-<field>-<n>`), so ids are reused after the bounded list
   rolls, making a notice non-unique across time.
3. **Low** - `sprayerWaterFreezeRisk` charges a 0.25 cold-start-equivalent risk
   to tractor-fed sprayers on every freezing night they are not laid up,
   including machines already out of service in the shop queue
   (`applyMachineColdExposure` does not skip `outOfService`).

## Coverage caveats

The self-propelled sprayer is acquisition-gated (35-day lead); its chain was
audited through the same seams plus its catalog row. Runtime not re-probed.
