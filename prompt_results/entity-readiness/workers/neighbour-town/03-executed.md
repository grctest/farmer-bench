# Stage 3 — Standing and effect (gate: Executed)

**Gate:** dispatcher validation, normalization and idempotency route to the real
handler; synchronous actions mutate state; work orders bind qualified resources
or queue with an actionable activation path; scheduler/Night systems actually run.
**Stakeholder stages covered:** §3.3 Standing and effect; part of §3.8 invariants.

## Evidence matrix

| Check | Exact source evidence | Class |
|---|---|---|
| Dispatcher guard chain reaches handler | `src/farmbench/runner/dispatcher.ts#invokeToolCore` applies call-id/size/phase/domain/dry-run/bankruptcy/schema guards then `normalizeToolArgKeys` then `tool.invoke` (`tools.md:21-23`; `registry-types.ts#normalizeToolArgKeys:354-377`); `assertStateInvariants(nextState)` at `dispatcher.ts:1620` | source-verified |
| Validation admits declared keys | `runner/tool-validation.ts#validateToolArgs` with `validationSchemaFor(domain,true)`; `registry.ts#TOOL_REGISTRY:859-903` builds `inputSchema` and `validationInputSchema` | source-verified |
| Result codes registered (rejections stay agent errors) | `tools/tool-codes.ts` registers `DUPLICATE_DONATION:589/835`, `INTAKE_CAPACITY_EXCEEDED:602/847`, `INVALID_COUNTERPARTY:604/849`, `MACHINE_ON_LOAN:606/851`, `NO_AUTHORITY:616/861`, `UNKNOWN_NEIGHBOUR:437`, `UNKNOWN_LOAN:434`; `dispatcher.ts#requireToolResultCode:725` | source-verified |
| Synchronous mutation | `registry/community.ts#commitDonation:347-400` writes intake + both standing stores in one replacement state; `mirrorNeighbourStanding:162-174` writes `state.neighbours[].standing` and `reputation['neighbour:<id>']` | source-verified |
| Idempotency is real | `deriveDonationTransferId` + `donationPreconditions:327-336` + `commitDonation` receipt; replay refuses before inventory/cash/standing change | source-verified |
| Standing bounds and persistence | `reputation.ts#adjustReputation:196-249` and `clampScore:528-535` bound 0..100; `community.ts#adjustNeighbourStanding:550-573` and `clampStanding:1174-1180` bound 0..100 | source-verified |
| Night actually runs for this entity | `engine/finance-system.ts#createFinanceSystem:159 → lifecycle-night.ts#communityComplaintsNight:15-27 → applyCommunityComplaintEvents + resetFoodBankIntake`; `engine/tick.ts#runTick:83-119` runs systems then `assertStateInvariants` | source-verified |
| **Critical exploit: lend/return mints cash + standing + NAV** | `registry/community.ts#share_equipment:1172-1287` pays `feeCents` as `custom_work` credit / `cash` debit on every `lend` and marks `onLoanTo`; `#return_equipment:1298-1381` closes the loan and grants +5 standing via `mirrorNeighbourStanding` with no elapsed-time/cost/cycle cap. `onLoanTo` is not read by scheduler capacity (only by `invariants-community.ts#assertCommunityEquipmentLoans`), so lending costs no capacity; +5 is not donation-originated so it is **not** neutralized by `scoring.ts#environmentalQualityBreakdown:637-649`. Any neighbour id, including `neighbour-town`, is accepted (`:1174-1178`) | source-verified (TWN-C1) |
| No work order needed | Donation/equipment/complaint handlers settle synchronously; no work-order binding applies to this entity | source-verified |

## Complete trace

- **Public tool/action + schema:** `donate`, `share_equipment` (`direction`/`mode`, `machineId`, `feeCents` ignored-and-echoed), `return_equipment` (`loanId`, `machineId`, `neighbourId`), `file_complaint`, `respond_to_complaint`.
- **Registration/availability:** `registry.ts#TOOL_REGISTRY` (unique names), `providerVisibleTools`, `availableToolsForState`; all community entries are `M/A/E` except read tools.
- **Handler:** `registry/community.ts#communityToolEntries`; `donate:1392`, `share_equipment:1172`, `return_equipment:1298`, `file_complaint:1622`, `respond_to_complaint:1778`.
- **Engine mutation:** `community.ts#adjustNeighbourStanding`, `#recordNeighbourComplaint:788-852`, `#mirrorNeighbourReputation:771-786`; `reputation.ts#recordCommunityReputation:444`, `#adjustReputation:196`; `ledger.ts#postLedgerEntry`.
- **Scheduler/Night caller:** `createFinanceSystem:159 → communityComplaintsNight → applyCommunityComplaintEvents:1638-1737` (complaints can target the town via `complaintTargetForKind('noise'/'trespass')` at `:1217-1232`) and `resetFoodBankIntake`.
- **Persisted state/invariants:** bounded scores in `state.neighbours` and `state.reputation`; equipment loans in `extendedSystems.communityEquipmentLoans` validated by `assertCommunityEquipmentLoans:145-198`; all re-checked by `assertStateInvariants` each tick/dispatch.
- **Observation/alert:** `communityAlerts:1740-1764` names `respond_to_complaint`; `get_reputation`/`get_community` read both standing stores.
- **Ledger/NAV settlement:** `applyCashLedger` posts balanced `cash` pairs; `scoring.ts#environmentalQualityBreakdown:629-653` prices non-donated neighbour standing at `STANDING_CENTS_PER_POINT = 400` (`scoring.ts:414`), so each minted +5 is a +2,000c NAV credit in addition to the cash fee.
- **Exact symbols:** `dispatcher.ts#invokeToolCore`, `#requireToolResultCode`; `registry/community.ts#share_equipment`, `#return_equipment`, `#commitDonation`; `reputation.ts#adjustReputation`, `#recordCommunityReputation`; `community.ts#adjustNeighbourStanding`; `finance/lifecycle-night.ts#communityComplaintsNight`; `scoring.ts#environmentalQualityBreakdown`.
- **Evidence class:** source-verified; no runtime probe.

## Assessment

**Partially functional with one Critical defect.** The canonical donation path
executes correctly and idempotently, and Night systems run. However TWN-C1 means
a town-addressable public tool pair mints unbounded cash, standing and NAV with a
same-day lend→return cycle; this is a core state-corruption/money-mint defect and
prevents classification as fully functional.
