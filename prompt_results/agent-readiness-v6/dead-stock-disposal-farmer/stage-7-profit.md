# Stage 7 — Profit

## Stage verdict: Not verifiable

Disposal posts real method fees, late fines and realism-gated compounding charges, but no prompt-vs-neglected counterfactual exists and the inspection side has no economic effect; source-only audit cannot claim the strategy pays.

## Scope

Compare prompt, late, compost, renderer, buried and neglected disposal through charges, disease, standing, cash and NAV.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `husbandry_task`, `manage_predation`, sale tools | source-verified |
| Provider schema/fallback/aliases | method/quantity aliases normalized | source-verified |
| Dispatcher validation | method sets and herd prerequisite | source-verified |
| Handler | method fees 1,500¢/5,000¢ and late fine 15,000¢ post to `losses`/`cash`; predation method fees post to `veterinary`/`cash` | source-verified |
| Engine mutation | compounding fines/complaints/outbreak in realism; death/head/NAV effects | source-verified |
| Scheduler/Night caller | `disposalCompoundingNight`, `advancePredationNight` | source-verified |
| Persisted state/invariants | cash/ledger agreement, bounded records/notices | source-verified |
| Observation | disposal deadlines and notices | source-verified |
| Ledger/NAV/scoring | `scoreFarmRun`, `computeDetailedNav`; committed reference seeds 1/2/3 = −2,095,172 / −3,531,137 / +1,315,119¢ | committed-artifact |

## Positive path

Prompt disposal avoids the flat late fine and, in realism, prevents compounding; careful method choice limits disease introductions and preserves standing.

## Negative/guard path

Neglected disposal charges late/compounding fines, docks standing and seeds outbreaks in realism; no measured persona margin is claimed.

## Findings

- **DS-G (Low):** no disposal-timing counterfactual/profitability floor. Fix: publish a paired prompt-vs-neglected lens in both rulesets through `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` on a profitable seed and a reviewed floor.
- **DS-A/DS-B (High/High):** the predation path does not clear the clock and inspection has no economic effect, as detailed at stages 3 and 6.

Source label: source-verified for mechanics; committed-artifact for baseline. No runtime probe was run.
