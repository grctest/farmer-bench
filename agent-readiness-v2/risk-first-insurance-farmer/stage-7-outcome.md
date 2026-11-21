# Stage 7 — Outcome

Can a defensive agent end solvent and turn a small profit on a fixed seed, and can the benchmark actually tell whether the risk-first strategy works?

## Intended behavior (design docs)

The root `README.md` states the published scripted 365-day result is evidence, not a profitability claim, and that FarmBench is "not yet a complete, proven-playable scored benchmark" (root `README.md:3-5`). `lat.md/runner-scripts#Lifecycle drivers` says drivers define canonical strategic behavior with calibrated score bands, with `survivalist` as the defensive driver and `oracle_partial` as a non-scoring control. `lat.md/scoring#NAV and outcomes` and `lat.md/runner-scripts#Scenario library validation` define rankability and bands; `lat.md/runner-scripts#Personas and scenarios` defines narrow behavior probes.

## What works now

- A solvent, completed outcome is reachable. `bankruptcyReason(state) === null` and `scoreFarmRun(...).outcome === 'completed'` are attainable on seed 1, and the dispatcher applies the bankruptcy gate to terminated calls (`src/farmbench/engine/scoring.ts:690`; `lat.md/runner-internals#Guards, limits, and validation`).
- NAV/profit reporting is dual-basis and `scoreFarmRun` returns opening/terminal, `profitCents` and `profitable` (`src/farmbench/engine/scoring.ts#scoreFarmRun`; `lat.md/scoring#NAV and outcomes`).
- Scenario/persona infrastructure can drive many seeds through public tools (`lat.md/runner-scripts#Personas and scenarios`).
- **The profit number is no longer dominated by the v1 appeal/prevented-planting faucets** — those are closed and verified (RF-1/RF-2 FIXED). Remaining profit from exploitation would have to come through the newly found non-crop loss path (RF-17).

## What is broken or missing now

1. **RF-7 (still-open) — there is still no risk-first driver.** `runLifecycleDriver` routes `scripted_farm_year`, `survivalist` and `oracle_partial` to the same `runScriptedFarmYears` call (`src/farmbench/runner/lifecycle-drivers.ts:546-557`), and `src/farmbench/runner/scripted.ts` contains no `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, non-crop, `open_incident`, `claim_disaster_aid` or `apply_grant` invocation. So no canonical fixed-seed result exercises the risk loop, while bands `survivalistMedianMinRatio`/`survivalistBankruptcyMaxRatio` (`lifecycle-drivers.ts:245-247`) measure a different strategy.
2. **RF-7 (still-open) — no risk-first persona.** `PERSONA_IDS` are scout, fair-employer, label-cutter, maintainer, baseline, diversifier and three sprayer probes (`src/farmbench/runner/personas.ts:23-33`); the nine probes exclude insurance, claims, incidents and disaster aid, so no narrow regression covers these mechanics.
3. **RF-17 (still-open, Critical) — the benchmark can still be gamed.** The seed-1 non-crop probe produced 50,000,000¢ of cash on a 100¢ sum insured with no underlying loss and no bankruptcy. A `profitable: true` result on this seed remains meaningless until the loss cap is added.
4. **A legitimate defensive season still loses cash.** The shipped reference loses roughly $50k/yr even after the correctness fixes (household draw $3,000/month, $225/acre rent and feed exceed one field's revenue), and `scripts/check-reference-year.ts` has no profitability floor because no seed clears one (`agent-readiness/implementation-status.md:181-183`). The narrower survival strategy cannot yet be demonstrated as playable/profitable.
5. **No end-of-year claim reconciliation view (still-open).** Although claim codes exist in `tool-codes.ts`, there is no `get_claims_status` tool summarizing policies, claims, denials, appeals, scheduled payouts and settled amounts; the agent must remember tool results across 365 days and hope the notice cap did not evict them (RF-10).

## Exact fixes

- Add a dedicated `risk_first` / `insurance_survivalist` lifecycle driver that enrolls crop + non-crop cover, files a timely loss and prevented-planting claim, opens/contains a playbook incident, files an acreage report, claims feed disaster aid and keeps payables current; publish a fixed-seed band (RF-7).
- Add a matching persona probe so every claim result code is regression-covered (RF-7).
- Cap non-crop losses before treating any profit number from this strategy as evidence (RF-17).
- Add a `get_claims_status` read tool summarizing the current year's policies, claims, denials, appeals, scheduled payouts and settled amounts.

## Fixed-seed evidence (seed 1)

Solvent outcome reachable; `bankruptcyReason` shared predicate at `scoring.ts:690`. `survivalist` and `oracle_partial` still route to `runScriptedFarmYears` (`lifecycle-drivers.ts:546-557`); no risk tool appears in `scripted.ts` or `PERSONA_IDS` (`personas.ts:23-33`). Non-crop exploit probe: `sumInsuredCents: 100`, `lossCents: 50,000,000` → `OK`, `50,000,000¢` with no bankruptcy implication. Reference economy still loses ~$50k/yr with no profitability floor.
