# Stage 7 — Profit

**Run record.** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks). All claims below are **source-verified** unless labelled otherwise.

**Stage verdict: Technical partial; economic Not verifiable.** The recorded year does reward avoiding wrong headers, rocks, overdue calibration, bad timing and downtime with more saleable bushels and real costs — the technical support is strong. But source arithmetic shows the persona's signature tuning layer cannot *increase* bushels or revenue above the no-settings default (`CSF-02`), and the rock-trap lever is dead (`CSF-01`). No fixed-seed persona run was authorized, so terminal NAV/profitability cannot be asserted. The committed reference year is unprofitable on all three seeds and says nothing directly about this persona.

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | All persona tools are registered and provider-visible (Stages 1–6); scoring reads `computeNav`/`scoreFarmRun` (`engine/scoring.ts#1032,#1305`). | source-verified |
| Reachable | Pass | A tuned harvest cycle is bookable and activatable without hidden state; settings/header/overrides are explicit (`registry-work-order-harvest.ts`). | source-verified |
| Executed | Pass | Live settlement, ledger, repair resume and NAV run in the engine (Stages 2, 6); terminal scoring uses opening/terminal NAV (`scoring.ts#1305-1313`). | source-verified |
| Effective | Partial | Wrong headers, rocks, overdue calibration, bad moisture/timing and downtime all reduce bushels or add real cash costs; **but** in-window settings equal the untuned default and there is no positive tuning uplift (`CSF-02`). | source-verified |
| Observable/recoverable | Pass | Harvest report, `get_inventory`, `get_nav_breakdown`, terminal score expose outcomes. | source-verified |
| Settled/durable | Pass | Cash/receivables/inventory post once; `parsePersistedScore` reconciles integer profit to opening/terminal NAV (`lat.md/provenance-integrity.md` §Snapshot integrity); NAV buckets survive tick/phase/year boundaries (`scoring.ts`). | source-verified |
| Repeatable/economical | Partial | A second harvest/settings cycle works structurally (settings reconfigurable, orders re-bookable, resume after repair); **economic viability not established** without a fixed-seed run, and tuning is structurally one-sided. | source-verified + not verifiable |

## Complete trace

- **Public tool / action + schema.** Configure/refuel/calibrate/repair/maintain/shop (Stage 2), `harvest_field` with settings/header/overrides (Stages 3–5), sale tools (Stage 6), `get_nav_breakdown`/`scoreFarmRun` reads.
- **Registration / availability predicate.** Single registrations; `M/A/E` for mutations, `'*'` for reads; `availableToolsForState` gates by domain/phase/cash/inventory/capacity.
- **Handler.** Tuning path: `configure_machine` persists `machine.combineSettings`; `createHarvestWorkOrder` writes `effectData`; `applyHarvestCompletion` settles; sales call `settledLotPriceCents`.
- **Engine mutation.** Bushel/cash effects: `combineLossFromSettings` quantity factor + dockage, `headerMismatchOutcome` loss, `rockIngestionOutcome` 25,000c + downtime, `moistureCoupledHarvestLossPct`, `workerSkillFactor`, fuel/wear in `createMachinerySystem`, repair ledger in `repair_machine`/shop.
- **Scheduler / Night caller.** `scheduler/index.ts` dispatch + `autoResumeDecision` carry-over; Night `machinery-system.ts` wear/breakdown/repair-resume and (dead) combine-loss copy.
- **Persisted state / invariants.** Lots, machines, ledger, NAV snapshots; `assertStateInvariants`, `parsePersistedScore`, `computeNav`; `SCORING_POLICY_HASH` pins scoring policy (`lat.md/provenance-integrity.md`).
- **Observation / alert.** `get_nav_breakdown` (`registry/observability.ts`), harvest report, terminal report; notices for `COMBINE_SETTINGS_LOSS` (dead copy only) and rock/stone damage.
- **Ledger / NAV settlement.** Balanced double-entry postings; `computeNav` buckets (cash, receivables, inventory at lot value, machinery at resale, structures, herds); holding and forced-liquidation marks; bankruptcy forces liquidation basis (`README.md` §Scoring).
- **Exact source symbols.** `computeNav`, `scoreFarmRun`, `SCORING_POLICY_HASH`, `parsePersistedScore`, `settledLotPriceCents`, `applyHarvestCompletion`, `combineLossFromSettings`, `rockIngestionOutcome`, `headerMismatchOutcome`, `machineRepairQuote`.

## Economic analysis (source-only)

1. **What the year rewards (supported).** A compatible header avoids the 18 % + 5 % mismatch loss; an engaged trap *would* avoid the 25,000c + 2-day rock bill (`CSF-01` makes it unreachable); on-time calibration avoids the 2 % base rotor loss (`crop-completion-harvest.ts#1023-1031`); in-window moisture/timing avoids moisture-coupled loss (`harvest-moisture.ts#373`); a skilled, rested operator grades better (`workerSkillFactor`); avoiding downtime keeps the combine bindable. These are real, settled economics.
2. **What it does not reward (CSF-02).** Because `combineLossFromSettings` starts at zero and only adds penalties, and loss has no crop/condition input, an agent that tunes concave/fan/speed/rotor/sieve to the neutral window cannot beat an agent that never supplies settings. `groundSpeedKph` has no work-rate cost, so the speed/throughput trade-off the persona assumes does not exist. Tuning is one-sided avoidance, not a productive edge.
3. **Second cycle / repeatability.** Structurally supported: `configure_machine` can rewrite settings, work orders are re-bookable, repair rewrites and resumes paused orders, and year-boundary snapshots persist. No runtime proof of a second harvest cycle was produced.
4. **Terminal state.** `computeNav` includes the tuned lots (inventory bucket) and machine condition/resale (machinery bucket); int profit reconciles opening vs terminal NAV. Not re-probed.
5. **Reference artifact (committed-artifact, not persona evidence).** `docs/reference/scripted-year-baseline.json`: ruleset `standard`, seeds `1`/`2`/`3`, 365 days, `scripted_farm_year`, profit −23,045,970 / −27,508,202 / −16,597,981 cents, all `profitable: false`, `harvestedCropLots: 0`. This is a generic scripted year (and, notably, harvests zero crop lots), so it neither proves nor disproves this persona. **Do not infer seed-1 or generic profitability.**

**Not re-probed.** No fixed-seed 365-day run, no terminal ledger/NAV observation, and no second-cycle run were authorized. Technical support and economic viability are reported separately; the economic result is **Not verifiable** source-only.
