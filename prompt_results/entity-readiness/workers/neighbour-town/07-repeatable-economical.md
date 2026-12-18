# Stage 7 — Profit, invariants and repeatability (gate: Repeatable and economical)

**Gate:** a second cycle or equivalent season path works, guard paths fail safely,
and a fixed-seed 365-day run can reach terminal state without harness faults.
Technical support and economic viability are reported separately; neither generic
reference profitability nor one seed establishes entity profitability.
**Stakeholder stages covered:** §3.8 Profit, invariants and repeatability.

## Evidence matrix

| Check | Exact source evidence | Class |
|---|---|---|
| Second-day/second-season capacity path exists | `community.ts#resetFoodBankIntake:325-341` restores the daily cap and preserves history; `donationStandingPoints[neighbourId]` is capped at 100 (`registry/community.ts#commitDonation:359-372`), so a repeat season cannot grant unbounded donated points | source-verified |
| Standing persists across a year boundary | `state.neighbours[].standing` / `reputation['neighbour:neighbour-town']` survive snapshots (`invariants-standing-reload.ts`); `deriveDonationTransferId` re-keys by `yearIndex` so no cross-year replay collision blocks a second season | source-verified |
| Guard paths fail safely (canonical donation) | `registry/community.ts#donationPreconditions:274-338` returns coded, non-destructive refusals before any mutation; codes registered in `tools/tool-codes.ts` and classified `rejected` | source-verified |
| Guard paths fail safely (equity mint) | **No guard**: `share_equipment` has no per-machine/year cycle cap and `return_equipment` grants +5 standing on any non-overdue return (`registry/community.ts:1245-1254,1347-1368`); `onLoanTo` is not a scheduler capacity gate | source-verified (TWN-C1) |
| Guard paths fail safely (receipts) | **No guard**: `commitDonation:373-383` never trims receipts; `assertFoodBankIntake:92` hard-fails above 10,000, so a high-frequency season can crash every subsequent tick/dispatch | source-verified (TWN-M4) |
| Technical support (second cycle) | Partial: canonical donation and complaint-response cycles repeat with bounded points, but the alias (TWN-M3), shared capacity (TWN-L1) and unbounded receipts (TWN-M4) remain | source-verified |
| Economic viability | No priced consumer of town standing in price/terms/service fees (TWN-M1); donated standing neutralized in NAV; a lend/return loop mints cash and NAV (TWN-C1); therefore a fixed-seed season cannot separate real town-driven profit from an exploit | source-verified / not verifiable from source alone |
| Runtime 365-day terminal state | Not re-probed. No dispatcher probe, no `bun test`, no live provider. No terminal hash, NAV or profit figure is claimed | not re-probed |
| Generic reference profitability does not transfer | `lat.md/scoring.md:101-103` records the committed reference-year attempts as `profitable:false` on seed 3; that is a whole-farm artifact, not town-entity profitability | committed-artifact |

## Complete trace

- **Public tool/action + schema:** repeatable community actions `donate`, `share_equipment`, `return_equipment`, `file_complaint`, `respond_to_complaint`; read actions `get_community`, `get_reputation`, `get_drift_risk`.
- **Registration/availability:** `registry.ts#TOOL_REGISTRY` unique, `providerVisibleTools`, `availableToolsForState`; phase `M/A/E` for mutations, `*` for reads.
- **Handler:** `registry/community.ts#communityToolEntries`; `commitDonation`, `mirrorNeighbourStanding`, `share_equipment`, `return_equipment`.
- **Engine mutation:** per-day intake reset, bounded donated points, unbounded receipts, cash fee on lend, +5 standing on return.
- **Scheduler/Night caller:** `finance-system.ts#createFinanceSystem:159 → communityComplaintsNight → resetFoodBankIntake`; `tick.ts#runTick` invariants.
- **Persisted state/invariants:** `state.extendedSystems.foodBank` (cap/points/receipts), `state.neighbours`/`state.reputation`, `state.extendedSystems.communityEquipmentLoans`; `assertFoodBankIntake`, `assertCommunityEquipmentLoans`, `assertStandingReloadRoundTrip`, `assertStateInvariants`.
- **Observation/alert:** `get_community` intake/history, `buildObservation.externalities.neighbours`, `communityAlerts`.
- **Ledger/NAV settlement:** `scoreFarmRun` dual basis; `environmentalQualityBreakdown` standing bucket; duplicate cash posting prevented by transfer id / loan id, but cash mint is a legitimate-looking post, not a duplicate.
- **Exact symbols:** `community.ts#resetFoodBankIntake`, `#deriveDonationTransferId`; `registry/community.ts#commitDonation`, `#share_equipment`, `#return_equipment`; `invariants-community.ts#assertFoodBankIntake`, `#assertCommunityEquipmentLoans`; `scoring.ts#scoreFarmRun`; `tick.ts#runTick`.
- **Evidence class:** source-verified; runtime not re-probed.

## Assessment

**Not functional economically; partially supported technically; not verifiable at
runtime.** The second-cycle capacity/points mechanics exist and canonical guard
paths fail safely, but the town-facing lend/return path mints cash and NAV without
a guard, receipts grow until a hard invariant fails, and town standing never
changes a settlement price, term or service fee. No fixed-seed 365-day run was
performed, so terminal-state reachability and entity profitability are not
claimed.
