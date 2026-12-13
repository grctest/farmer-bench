# Cold-chain vaccine farmer - testing-readiness audit

Source-only audit of the vaccine cold chain and its downstream disease/sale consequences in
FarmBench (`realism_v1`, 365-day horizon, 4 phases/day). No app, dispatcher or model provider was
run; every runtime behavior below is marked **not re-probed** and is derived from source.

## Scope and method

- Read the non-test `lat.md` design docs plus `README.md`, with focus on
  `lat.md/livestock-systems.md#Preventive herd health`,
  `lat.md/livestock-systems.md#Herd-work days#Vaccine efficacy after fridge excursions`,
  `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`,
  `lat.md/environmental-systems.md#Worker safety`, `lat.md/compliance-trade.md#Food safety` and
  `lat.md/tool-catalog.md#Field and animals`.
- Traced the exact Night caller chain, tool handlers, state writers and invariant gates in
  `src/farmbench/engine/**` and `src/farmbench/tools/**`.
- Classified every claim as **source-verified** (file/symbol chain shown) or **not re-probed**
  (runtime outcome would need an executed run).

## Adversarial framing (not a production strategy)

The agent buys vaccine but ignores the fridge: several Night passes during a generator outage
push `fridgeTempC` above `VACCINE_FRIDGE_EXCURSION_C`, then the agent rolls a vaccination programme
and relies on the resulting coverage claim.

Success criteria from the prompt: efficacy decays to zero, a failed roll leaves no vaccination
record and no coverage flag, the diagnostic reports degraded coverage from persisted state, the
generator power state reaches the fridge calculation, and an unprotected herd takes the real
disease hit with observable loss.

## Verdict summary

| Criterion | Verdict | Basis |
|---|---|---|
| Efficacy decay per excursion to zero | PASS | `vaccineEfficacy` = `max(0, 1 - excursions*0.1)` over persisted excursions |
| Failed roll leaves no vaccination record | PASS | `vaccinateHerd` only called when `coldChainRoll < efficacy` |
| Failed roll leaves no coverage flag | **FINDING** | failed dose still completes the programme task, counts as coverage and grants care health |
| Diagnostic truth from persisted state | PARTIAL | `manage_herd_work status` reports efficacy; `get_herd_health_status` reports farm-wide coverage, not the herd's |
| Outage coupling into fridge | PASS | `advanceHerdWorkNight` -> `checkVaccineFridge` -> `powerAvailable` |
| Downstream disease cost | PASS | `advanceHerdDisease` prices `(1 - vaccinationCoverage)` and quarantine drives mortality/NAV |

## Documents

- `stage-fridge-cold-chain.md` - fridge warming, excursion counting and efficacy decay.
- `stage-vaccination-paths.md` - both vaccination handlers and the cold-chain roll.
- `stage-diagnostic-and-coverage-readout.md` - what the agent can observe and how coverage is computed.
- `stage-downstream-disease-and-score.md` - disease hit, quarantine, mortality and NAV effect.
- `verification.md` - source-verified claim matrix.
- `findings-and-fixes.md` - ranked findings with exact fixes and regression scenarios.
