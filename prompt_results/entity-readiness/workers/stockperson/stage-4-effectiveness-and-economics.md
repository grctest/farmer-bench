# Stages 9-12: effectiveness, failure modes, observation, economics

Covers section-3 stages 9-12 for the `stockperson` specialty.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 9 | BCS / weigh | `manage_herd_work action=weigh` | `runWeighSession` | `conditionScoreHistory` | Night tick appends | herd history | `bcsTrend` | n/a | `herd-work.ts:153-175`, `:354-386`, `foundation.ts:441` | source-verified |
| 9 | FEC / drench | `manage_herd_work action=drench` | drench handler | parasite programme, withdrawal | Night | `parasiteProgramme` | drench result | product cost | `herd-work.ts:176-189`, `livestock-husbandry.ts#drenchEfficacy` | source-verified |
| 9 | trim / hoof trim | `manage_herd_work action=trim|hoof_trim` | session handler | hoof/trim records, welfare | Night | session records | result | cost | `herd-work.ts:164-175` | source-verified |
| 9 | quarantine / movement / disposal | see stage 3 | quarantine/sale/care handlers | herd stamps, movement records, carcass removal | sale gate / Night | herd + movements | `standstill_status` | costs/fines | `registry-livestock-sales.ts:1551-1593`, `animal-care.ts:669-796` | source-verified |
| 10 | no-show/injury/quit | passive | attendance, `rollInjury`, resignation | availability/pay | Night | worker fields | notices | withheld pay | `task-assignments.ts:531-568`, `labor-system.ts:212-276`, `:859-888` | source-verified |
| 11 | herd/worker observation | observe entry | `buildObservation` | none | reads | n/a | specialty, duties, diagnostics, bedding, blocked work | n/a | `observe-views.ts:2939-3110`, `:3164` | source-verified |
| 12 | scoring/invariants | runner / Night | `scoreFarmRun`, `assertStateInvariants` | NAV/scoring | Night/year boundary | ledger, herds, labour | score | assets and liabilities | `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants` | source-verified (path); runtime not probed |

## Trace notes

- **Duties reach real herd state.** Weigh sessions append BCS history, drench drives the parasite programme and withdrawal, trim records hoof work, quarantine stamps the herd, disposal removes carcasses, and health diagnostics record bounded noisy results. These are mutations, not notices.
- **Herd-health diagnostics interact.** `run_herd_diagnostic` requires the stockperson for a named worker and uses operator skill plus certifications (`herd-health.ts:62-109`); the programme profiles carry their own minSkill floors (`herd-health-programme.ts:27-52`). FEC results feed drench decisions (`herd-work.ts:53-76`, `:176-189`).
- **Failure modes are specific and non-destructive.** Attendance no-show/late reduce pay and reliability; injuries remove availability with recovery; quits leave wages payable; a missing specialty returns `OPERATOR_NOT_QUALIFIED` with `manage_workforce`. A failed health review withholds pay without destroying it.
- **Observation discloses state.** Worker rows report specialty, duty status, standing duties and night exposure (`observe-views.ts:3072-3097`); herd rows report care ages and bedding (`:3164`); `get_herd_status` publishes leaded care status (`foundation.ts:330`, `:592-603`).
- **Economics.** Treatment costs post to the ledger and avoided losses are engine effects; no 365-day run was performed, so stockperson profitability is **not established**. Invariants and year-boundary persistence are implemented but not exercised.

## Stage verdicts

- Stage 9: **Partially functional** (many duties reach herd state; quarantine/disposal/procedures not specialty-bound - SP-01).
- Stage 10: **Partially functional** (specific failures, but shared blocked-duty/night-work defects apply).
- Stage 11: **Fully functional** (source-verified disclosure).
- Stage 12: **Not verifiable** for economics; durability paths source-present.
