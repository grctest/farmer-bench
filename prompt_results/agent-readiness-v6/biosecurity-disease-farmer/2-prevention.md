# Stage 2 — Prevention (vaccination, diagnostics, predation/hygiene)

Gate verdict: **Partially functional** (source-verified). Vaccination really reduces Night disease risk through stored records + programme coverage; predation/hygiene really feeds introduction risk — but only for opt-in registered herds, and one vaccination path overstates stored efficacy.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `husbandry_task task=vaccinate` M/A/E | `animalCareToolEntries` (`tools/registry/animal-care.ts:295`) | care task + cold-chain roll `uniform(seed,'livestock',day,'vaccine:<herd>:<year>')` | `vaccinateHerd(candidate,pathogen,clock)` **efficacy default 1** if roll passes | risk uses stored record | `herd.vaccinations[]` (≤5, 1y) | `vaccineEfficacy/vaccineEffective` in result (`:777`) | care cost posted | `animal-care.ts:545-573`; `engine/livestock-disease.ts:361-389 vaccinateHerd` | source-verified | Effective~ (BF-E) |
| `schedule_health_programme` / `run_herd_diagnostic kind=vaccinate` M/A/E, livestock-gated | `herdHealthToolEntries:20-133` orders 94.1/94.2, `prerequisite:'livestock'` | `runHealthDiagnostic` passes real `vaccineEfficacy(nextState)` | `vaccinateHerd(...,efficacy)` + care stamp | `healthCoverageRiskFactor(coveragePct)` in disease risk | healthProgramme tasks + vaccinations | `get_herd_health_status` | debit `veterinary`/credit `cash` | `engine/herd-health-programme.ts:323-356` | source-verified | Effective ✓ |
| `manage_predation register|install|hygiene|dispose` M/A/E order 95.4 | `predationToolEntries` | `registerPredation/installPredatorControl/checkBarnHygiene/chooseDisposalMethod` | controls/costs, bedding→95, pests seeded | `advancePredationNight` ← `createLaborSystem` (`labor-system.ts:836`, unconditional call; per-herd skip if unregistered `predation.ts:673-675`) | `herd.predation` | `predationAlerts` via observe-views | `pay()` per action | `tools/registry/predation.ts:23-171`; `engine/predation.ts:566-601 checkBarnHygiene` | source-verified | Executed (opt-in) |

## Trace

- Vaccine efficacy into risk: `advanceHerdDisease` uses `vaccinationCoverageFor(herd,pathogen,input,vaccineEfficacy)` per dose 0.25 (`livestock-disease.ts:226-242,277-294`); annual risk formula in lat + code. A paid task is **not** proof of immunity: both paths roll `uniform < vaccineEfficacy(state)` (fridge excursions, herd-work audit) before recording; a failed roll charges the vet/care fee and records no vaccination — result discloses `vaccineEffective:false` on diagnostic path.
- **BF-E inconsistency:** husbandry path calls `vaccinateHerd(candidate, pathogen, clock)` omitting efficacy → stored `efficacy=1` (`livestock-disease.ts:365 boundedEfficacy(1)`), while diagnostic path passes fridge efficacy (`herd-health-programme.ts:349-354`). Same cold chain, two stored truths; Night coverage reads the stored value. Also `vaccinateHerd` min-interval 30d returns herd unchanged yet care fee already committed by caller (husbandry path credits reserves before vaccinate call — order at `animal-care.ts:532-573`).
- Caller pathogen: husbandry defaults `'respiratory'`, accepts any string `pathogen` arg (no closed-set check in handler slice read) — vaccinating against a non-existent pathogen still records coverage for that label; Night only draws pathogens from `pathogensForHerd`, so useless labels are inert rather than harmful.
- Hygiene→risk: `predationIntroductionMultiplier` = (1+(90−bedding)/300+pests×0.01+uncollected×0.02)×disposalFactor (`predation.ts:827-846`), folded (×neighbour, cap 2, floor via max(1,…)) into `advanceHerdDisease` at `livestock-tick.ts:1104-1117`. Night decay: bedding −1.5 (floor 40), pests +1 w.p.0.3 (`predation.ts:679-693`). **Registered herds only** — unregistered herds keep fox-raid path in tick and multiplier 1.
- Disposal method choice stops disposal-compounding via `recordDisposalCareTask` (`predation.ts:545-562`) — real effect, not just a label.

## Gate assessment

Exposed ✓, Executed ✓, Effective ✓~ (BF-E), Observable ✓ (diagnostic result), Settled ✓ fees post once per call (repeat vaccinate within 30d still charges care fee — friction).
