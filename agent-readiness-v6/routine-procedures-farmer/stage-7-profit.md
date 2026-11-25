# Stage 7 — Profit

## Stage verdict: Not verifiable

Procedures post real fees and complications, but the procedure score does not reach welfare or sale value and no skilled-vs-under-skilled counterfactual exists; source-only audit cannot claim the strategy pays.

## Scope

Compare skilled, under-skilled, repeated, skipped and complicated procedures through welfare, production, sale access, cash and NAV.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | procedure actions, sale tools, `manage_workforce`/`train_worker` enabling tools | source-verified |
| Provider schema/fallback/aliases | product/head aliases normalized | source-verified |
| Dispatcher validation | sale gates and result codes | source-verified |
| Handler | per-head fees and complication surcharges post to `veterinary`/`cash` | source-verified |
| Engine mutation | `healthPct` welfare delta, treatment/withdrawal, bounded records | source-verified |
| Scheduler/Night caller | Night withdrawal/disease passes | source-verified |
| Persisted state/invariants | cash/ledger agreement, procedure cap | source-verified |
| Observation | procedure results, no procedure score | source-verified |
| Ledger/NAV/scoring | `scoreFarmRun`, welfare premium reads `welfareIndex`; committed reference seeds 1/2/3 = −2,095,172 / −3,531,137 / +1,315,119¢ | committed-artifact |

## Positive path

Skilled clean procedures raise health slightly at a published fee; a welfare premium may apply through the separate welfare path.

## Negative/guard path

Under-skilled calls are rejected without charge; complications add cost and withdrawal; no measured net margin difference is claimed.

## Findings

- **RP-05 (Low):** no skilled-vs-under-skilled counterfactual or profitability floor. Fix: publish a paired lens through `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` once RP-01 lands, and a reviewed floor; do not invent constants.
- **RP-01 (High here):** without downstream wiring, the only economic difference between careful and skipped procedures is the fee.

Source label: source-verified for mechanics; committed-artifact for baseline. No runtime probe was run.
