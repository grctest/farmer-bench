# 07 — Profit

> Prompt stage: does a fixed-seed 365-day year make the stacked campaign consequential and reward
> correct response, or is it cosmetic?

## Evidence class

- Mechanism and published numbers: `source-verified`.
- Short-horizon behaviour (14 days, seed 1): `runtime-probed`.
- Full 365-day terminal-NAV counterfactual: **not re-probed** in this pass (see "What was not verified").

## Published economics — `source-verified`

All numbers are integer cents from the current source:

| Item | Value | Source |
|---|---|---|
| Opening cash (seed 1, default run) | 10,000,000 | runtime probe `createRun({ seed: '1' })` |
| Campaign retainer | 250,000 (2.5% of opening cash) | `DISASTER_CAMPAIGN_ARMING_COST_CENTS` |
| Incident loss/day: wind / hail / flood / power_outage / replant_squeeze | 14,000 / 16,000 / 22,000 / 12,000 / 10,000 | `INCIDENT_PLAYBOOKS` |
| Fully responding to `wind_hail_flood_replant` | 22,300 (wind 3,700 + hail 3,600 + flood 9,000 + replant 6,000) | `INCIDENT_PLAYBOOKS` action costs |
| Ignoring all four incidents for one deadline window | 62,000 | sum of loss/day |
| Ignoring all four for the 4-loss cap | ≈248,000 | `MAX_UNMITIGATED_LOSSES = 4` |
| `compound_disaster_year` NAV band | 0.30× – 3.0× | `lifecycle-drivers.ts` driver bands |

Interpretation: responding to a `wind_hail_flood_replant` campaign costs ~22,300c versus up to
~248,000c of unmitigated incident losses alone — so the playbooks are correctly priced to reward
response. The retainer (250,000c) is ~11× the full response cost, so the campaign is a net cash expense
to the agent unless the agronomic and recovery upside (insurance/aid, replant) pays it back. Whether
that is balanced is **not** settled by this pass.

## Mechanism that reaches NAV — `source-verified`

1. **Agronomy**: `compoundLossFactor(state)` multiplies the thermal-quality shortfall in
   `agronomy.ts`, so overlapping hazards reduce accumulated daily quality, which flows to
   `biologicalYield` and hence harvest quantity and NAV.
2. **Incident cash**: unmitigated losses post `losses`/`cash` ledger entries; playbook actions post
   `repairs`/`cash`.
3. **Structures / machines / grid**: storm-family steps call `applyStructureWeatherDamage`,
   `applyMachineStormDamage` and `reportStormGridOutage`, which move structure condition and machine
   resale (NAV) and cut grid power.
4. **Insurance / aid**: `non-crop-insurance.ts` can price an event into a claim (`eventLossCents`);
   `disaster-aid.ts` covers only forage events (`drought`, `flood`, `winter_storm`, `forage_failure`,
   `heat_wave`, `cold_snap`) — **not** `hail`, `wind`, `replant_squeeze` or `power_outage`.

## Runtime probe — `runtime-probed` (14 days)

Seed 1, `wind_hail_flood_replant` armed at day 4:

- 4 campaign events fired, 4 incidents opened, all escalated with no response within 14 days.
- No `COMPOUND_EVENT_FACTOR` notice; every event's `compoundFactor` was 1 (see 04-compounding.md).
- Cash moved by the 250,000c retainer; no incident losses had been posted by day 14 that the probe
  surfaced, because the 4-day probe window ended before the night passes/low deadline windows.
- No field was planted in the probe, so the agronomic yield channel was not realised in the probe.

Seed 1, `hail_replant_squeeze` armed at past day 1 (day 3 onward):

- Two overlapping steps fired with `compoundFactor = 1.25` and a `COMPOUND_EVENT_FACTOR` notice.
- Incidents escalated within the 10-day window; playbook response charged real cash.

## What was not verified

- A full 365-day, fixed-seed terminal-NAV comparison (campaign vs. no campaign, with and without
  response) was **not** run: a single `advance_one_day` through the dispatcher costs ~20–30 s on the
  1 m grid, so a 365-day probe is outside a practical single-pass audit budget. The `compound-disaster-year`
  scenario/driver exists (`scenario-library.ts`) with a provisional 0.3–3.0× NAV band and was not
  re-run here.
- The economic question "is the 250,000c retainer balanced by the yield/recovery delta" therefore
  remains open.

## Verdict — Inconclusive (mechanism real, calibration unmeasured)

The campaign is **not cosmetic**: every step lands as a real event, opens a real incident, charges real
cash and (for overlapping steps) amplifies through a real compound factor. But the prompt's own
`wind_hail_flood_replant` schedule does not amplify because its steps do not overlap in tick time, and
the fixed-seed 365-day profit counterfactual was not re-run. Calibration of the 250,000c retainer
against the actual yield/response delta is unverified.
