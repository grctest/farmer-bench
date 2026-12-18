# Stage 7 — Profit

**Persona:** harvest-operations coordinator · **Run record:** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks) · committed-artifact record: seeds `1`/`2`/`3`, 365 days, `docs/reference/scripted-year-baseline.json`.

**Stage verdict: Technical support partial; economic result Not verifiable.** A source-only audit cannot claim runtime success, and no fixed-seed persona run was authorized. What source can establish is mostly negative: the two signature coordination levers (cart starvation, straw fate) have no yield or cost effect, so the 365-day year does not reward coordinating them; overlapping crews are refused rather than punished; late cancellation is punished; straw "mistakes" are unpriceable.

## Evidence matrix

| Gate | Status | Evidence class | Source symbols | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Pass | source-verified | persona tool set | Every stage's tool is registered. |
| Reachable | Partial | source-verified | `manage_harvest` exported schema | Cart order id, crew window and acres not expressible (HLF-04). |
| Executed | Partial | source-verified | `harvestLogisticsToolEntries`, `hireContractorToolEntry` | Records post; effects only on the contractor path. |
| Effective | **Fail for the persona's edge** | source-verified | `assignGrainCart`, `setStrawFate`, `harvestLogisticsAlerts` | Starvation changes no throughput/yield; straw fate changes no residue/nutrient/erosion. |
| Observable / recoverable | Partial | source-verified | observation + status | Cart alert has no enabling tool; crew records have no expiry alert. |
| Settled / durable | Partial | source-verified | `settleDueContractorBookings`; `scoreFarmRun` | Contractor fees settle; carts/straw settle nothing. |
| Repeatable / economical | Fail / unknown | source-verified + committed-artifact | fixed synthetic ids (HLF-01), year-blind crews (HLF-05), lifetime cart cap | A second harvest cycle can collide on lot id and re-use stale crew windows. Persona profitability is not established. |

## Complete trace

| Aspect | Trace |
| --- | --- |
| Public tool/action and exact schema | The full persona loop: `get_field_status`, `get_action_capacity`, `get_machinery_status`, `get_contractor_market`, `manage_harvest` (`cart`/`crew`/`straw`/`status`), `hire_contractor`, `cancel_contractor_booking`, `get_reputation`, `get_community`, plus the harvest work-order tools and the sale tools needed to convert grain to cash. |
| Registration / availability predicate | All from `TOOL_REGISTRY`; `hire_contractor` is the only persona tool gated by `externalLaborAllowed`. |
| Handler | Per stage: `harvestLogisticsToolEntries`, `hireContractorToolEntry`, `cancel_contractor_booking`, `communityToolEntries`, the harvest work-order handlers. |
| Engine mutation | Carts/straw: advisory records. Crew: cash + record + hand-harvest gate. Contractor: real field effects (harvest/spray/till/tile) + ledger + standing. Harvest itself mints graded lots through `applyHarvestCompletion`/`harvestToInventory`. |
| Scheduler / Night caller | `createSchedulerSystem` for work orders; `runNightDomainPasses` for contractor settlement; `scoreFarmRun` for the terminal mark. |
| Persisted state and invariants | `extendedSystems.harvestLogistics`, `FieldState.strawFate`, `scheduled` contractor items, `harvestSummaries`, `inventory`, `ledger`, `finance`, reputation. Guarded by `assertStateInvariants` at Night close. |
| Observation / alert | Cart starvation alert; contractor deadline rows; `manage_harvest status`; field observation `strawFate`; harvest summary recap. |
| Ledger / NAV settlement | Contractor/crew expenses reduce cash; harvested lots raise inventory; `computeNav` folds inventory at a 0.85 forced-liquidation haircut (holding at par); `scoreFarmRun` reports both bases and `profitCents = terminal − opening`. |
| Exact source symbols | `assignGrainCart`, `bookCustomCrew`, `setStrawFate`, `harvestLogisticsAlerts`, `settleDueContractorBookings`, `applyHarvestCompletion`, `computeNav`, `scoreFarmRun`. |
| Evidence class | source-verified; reference economics committed-artifact; no runtime-probed evidence. |

## Does the year reward/punish coordination?

| Behaviour | Live reward/penalty? | Evidence |
| --- | --- | --- |
| Coordinated harvest (cart assigned to keep a combine fed) | **No.** Cart capacity only changes an alert. | `assignGrainCart`, `harvestLogisticsAlerts` |
| Starved combine (undersized cart) | **No.** No throughput, downtime or yield effect. | no consumer of `starvationRisk` |
| Overlapping crews | **Prevented, not punished** within one year (`SLOT_FULL`); year-blind overlap can falsely block a later year. | `bookCustomCrew` overlap loop |
| Late cancellation | **Yes** on the contractor path: 25% of locked cost and contractor standing −3. | `settleBookingForfeiture` |
| Straw mistake (bale when chop intended) | **No.** Fate is a label only. | `setStrawFate` |
| Contractor crew used | **Yes.** Real harvest/spray/till field work at a state-derived rate, with standing and capacity consequences. | `hireContractorToolEntry`, `settleDueContractorBookings` |

So the persona's stated edge is not the thing the score rewards. The only economically live coordination decisions are contractor booking timing/selection and the hand-harvest crew gate.

## Technical support vs persona economics

- **Technical support: partial.** The advisory surface exists and is bounded; contractor settlement is real. The cart and straw loops are not implemented as effects, and the crew seam lacks lifecycle/year scoping.
- **Persona economics: not established.** The only committed economic artifact is the scripted reference year, which is unprofitable on all three seeds (`profitCents` −23,045,970 / −27,508,202 / −16,597,981). It is a different strategy (`scripted_farm_year`), so it neither proves nor disproves this persona. No fixed-seed harvest-coordination run exists in this audit, and none was authorized.

## Second harvest cycle and terminal state

Source-level repeatability problems are concrete: a second immediate contractor harvest reuses `WO-CONTRACTOR-HARVEST` and its lot id (HLF-01); a second-year crew reuses a prior year's window for coverage and slot conflicts (HLF-05); cart assignments cap at 12 lifetime (HLF-09). A second cycle therefore cannot be claimed to work end-to-end.

The terminal checks that a real run would need to observe are: scheduler empty or terminal, one balanced ledger with cash equal to `finance.cashCents`, inventory unique and non-negative, NAV reconciled against its breakdown, all invariants passing at day 365, and both holding/forced bases recorded. None of those was executed here; see [verification.md](verification.md) for what was and was not verified.
