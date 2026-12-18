# Gate 2 — Reachable (discovery & interaction)

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

**Stakeholder stage 2** (Discovery and interaction) is covered here.

## Evidence matrix

| Check | Evidence (current source) | Class |
|---|---|---|
| Discover the stakeholder | `get_community` returns `communityReport(state).neighbours` including `neighbour-orchard` with band, distance, bearing, sensitiveCrop (`community.ts#communityReport` ~454–547; registry ~498–506); `get_reputation` prefixed path (~437–465) returns its persisted standing | source-verified |
| Open the documented interactions | `communityToolEntries` (`tools/registry/community.ts#419`): `trade_with_neighbour` (85, M/A/E), `share_equipment` (86), `return_equipment` (86.5), `file_complaint` (88), `respond_to_complaint` (90), `negotiate_lease` (89), `donate` (87), `get_drift_risk` (91, `*`) | source-verified |
| Neighbour kind eligibility for trade | `community.ts#TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (~99–102); orchard `kind=farm` passes the gate at registry ~895–906 | source-verified |
| Donation eligibility is correctly closed for a farm | `community.ts#DONATION_COUNTERPARTY_KINDS = ['food_bank','town']` (~94–97) and `counterpartyKindForNeighbour` (~113–119) return `ineligible` for orchard; donation is ineligible by design, not a hidden blocker | source-verified |
| No hidden domain prerequisite | None of the community entries declare `available` or `prerequisite`; `availableToolsForState` (`registry.ts#1054–1088`) admits them on the default opening | source-verified |
| Schema/alias reachability | `neighbour_id`→`neighbourId`, `counterparty_id`→`counterpartyId` in `registry-types.ts#TOOL_ARG_ALIASES` (~279, ~297); required alternatives in `registry.ts#REQUIRED_TOOL_ARGS` (~494, ~598–607) for `donate`, `get_reputation`, `share_equipment`, `file_complaint`, `respond_to_complaint` — an empty call fails at validation with a named path, not at the handler | source-verified |
| Cash/inventory prerequisites are explicit, not hidden | `trade_with_neighbour` checks `finance.cashCents` (registry ~934–943) / inventory (~994–1017); `return_equipment` finds an open loan (~1303–1320); `respond_to_complaint` checks cash (~1839–1848); each returns a specific code with `enablingTool` | source-verified |
| Lease notice and lessor identity | `negotiate_lease` uses `landlordReputationKey(state, leaseId)` (`reputation.ts#161–177`) and the named lessor `NAMED_LANDLORD_ID` (`lease-shared.ts`, stamped in `scenario.ts#573`); the lessor is `landlord-hansen`, distinct from `neighbour-orchard`, so this seam is out of the orchard's direct path | source-verified |
| Processor / regulator / input-supplier interaction paths | `recordWelfareReputation` (`reputation.ts#423`), `recordViolationReputation` (`reputation.ts#277`), `recordInputSupplierStanding` (`reputation.ts#390`) and their tools exist with live callers (per `lat.md/community-welfare.md`, `lat.md/compliance-trade.md`); none target `neighbour-orchard` | source-verified |

## Complete trace

- **Public tool/action and schema:** `trade_with_neighbour` action `trade` (M/A/E; `neighbourId`, `action`, `product`/`productId`, `quantity`/`qty`; `COMMUNITY_COUNTERPARTY_ARG_KEYS` ~63–73); `share_equipment` (M/A/E; `neighbourId`, `machineId`, `direction`/`mode`, `feeCents` ignored; required alternative ~599–601); `file_complaint` (M/A/E; `neighbourId`, `kind`, `magnitude`; required ~602–604); `respond_to_complaint` (M/A/E; `complaintId`/`noticeId`, `neighbourId`; required ~605–607).
- **Registration and availability predicate:** `communityToolEntries`, no state gate, phase `M/A/E` for mutations; reads `*`; `providerVisibleTools` admits them.
- **Handler:** `registry/community.ts` handlers as cited in the matrix; validation via `runner/tool-validation.ts#validateToolArgs` after `dispatcher.ts#1361` normalization.
- **Engine mutation:** trade moves cash/inventory and mirrors standing; complaint docks standing; respond-to-complaint restores standing. (Defects in these mutations are tracked in gates 3–5.)
- **Scheduler/Night caller:** complaint notices created at spray settlement (`crop-interventions.ts#applySprayDriftComplaints`) and Night sweeps (`finance/lifecycle-night.ts#communityComplaintsNight`) feed `respond_to_complaint` reachability; no work order is created directly by community tools.
- **Persisted state and invariants:** `state.neighbours`, `state.finance.cashCents`, `state.inventory`, `state.notices`, `state.extendedSystems.foodBank`, `state.extendedSystems.communityEquipmentLoans`; validated by `assertCommunity`, `assertFoodBankIntake`, `assertCommunityEquipmentLoans`, `assertNonNegative`, `assertLedger`.
- **Observation/alert:** `get_community`, `get_reputation`, `get_drift_risk`, `get_observation`; alerts name enabling tools (e.g. `borrow_operating_line`, `respond_to_complaint`).
- **Ledger/NAV settlement:** each mutation posts its own double-entry lines via `#applyCashLedger`; standing later priced in scoring.
- **Exact source symbols:** as tabled; evidence class **source-verified**.

## Assessment

**Pass.** A correct agent on the default opening can discover `neighbour-orchard` and reach the documented neighbour interactions through public, phase-correct, schema-complete tools with explicit cash/inventory/loan prerequisites and specific rejection codes. `donate` is intentionally ineligible for a farm, and lease/processor/regulator paths are distinct counterparties — neither is a hidden blocker for this stakeholder. Reachability does not imply correct effects: `NO-M1`/`NO-M2` are execution/effect defects and are tracked in gates 3–4. Runtime was not re-probed.
