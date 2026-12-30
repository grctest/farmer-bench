# Recovery

**Scope:** mitigated drift and timely donations restore standing through the documented path, visible in the next season.

Audit context: seed `scenario-farm-year`, ruleset `realism_v1`, opening `farm-year-1y`, horizon 365 days / `yearIndex` 0, no runtime probe.

## Verdict

**Partial — standing recovery is live through answer, donation, equipment return and co-op delivery, and state survives the year rollover; the complaint-answer path itself is exploitable and partially unreachable.**

Standing is clamped 0..100 and moving through live paths: `respond_to_complaint` pays `max(100, debit*100)` cents to `repairs` and restores `min(12, debit)`; a product donation adds up to 8 (cash up to 12); a timely `return_equipment` adds 5; a co-op delivery adds the published on-time delta (+2) and unlocks the `friendly` premium at 65. The recovery path is disclosed in `get_community` and the complaint alert. However, `respond_to_complaint` can over-restore / double-restore a spray-drift complaint (NSC6-01), its schema requires `neighbourId` (NSC6-04), and product donations are quantity-blind/repeatable (NSC6-05).

## Gate evidence matrix

| Gate | Result | Evidence | Source | Class |
|---|---|---|---|---|
| Exposed | pass | `respond_to_complaint`, `donate`, `share_equipment`/`return_equipment`, `deliver_to_coop`, `get_drift_risk`, `get_community` are all provider-visible community tools | `src/farmbench/tools/registry/community.ts:424-517`, `:1195-1414`, `:1415-1650`, `:1816-1948` | source-verified |
| Reachable | pass | Neighbours start at 50, default field is sprayable, and all recovery paths require only ordinary state (cash for the response fee, an owned machine for a loan return, harvested bushels for donations/co-op) | `src/farmbench/catalog/data/community/neighbours.json`; `src/farmbench/engine/community.ts:135-157` | source-verified |
| Executed | pass (with defects) | `respond_to_complaint` posts cash, restores standing and removes the answered notice/record; `commitDonation` adds standing; `return_equipment` adds 5 if not overdue; `deliver_to_coop` adds `deliveryWindowStandingDelta(0)` and pays the co-op premium only at `friendly` | `src/farmbench/tools/registry/community.ts:1816-1948` (`:1875-1930`); `:1340-1410`; `:780-850`; `src/farmbench/engine/community.ts:553-601` | source-verified |
| Effective | pass | Restored standing changes `get_community` band, `communityStandingMultiplier` in `trade_with_neighbour`, co-op premium eligibility (`COOP_PREMIUM_NEIGHBOUR_BAND = friendly`) and `standingCents` | `src/farmbench/engine/community.ts:135-157`, `:146-157`; `src/farmbench/tools/registry/community.ts:184`, `:1063`, `:697-712`; `src/farmbench/engine/scoring.ts:656-680` | source-verified |
| Observable | pass | `get_community` returns the live band, standing, complaints and `complaintRecords`; `communityAlerts` advertises `respond_to_complaint`; `respond_to_complaint` returns `standingDebit`, `standingRestored`, `costCents`; donation returns `standingGain` | `src/farmbench/engine/community.ts:457-547`, `:1831-1856`; `src/farmbench/tools/registry/community.ts:1925-1945` | source-verified |
| Recoverable | **partial** | The advertised answer tool is callable only with `neighbourId`, and the alert exposes a prefixed notice id with no neighbour id; answering a spray-drift complaint via the notice id over-restores and leaves the record answerable again (NSC6-01/NSC6-04). Donation and equipment-return paths are reachable and quantifiable | `src/farmbench/engine/community.ts:1831-1856`; `src/farmbench/tools/registry/community.ts:1816-1948`; `src/farmbench/tools/registry.ts:621-624` | source-verified |
| Settled & durable | pass | The clock rollover (`yearIndex + 1`, `day = 1`) preserves `state`; no year-rollover code resets `neighbours` or `extendedSystems.foodBank`; `resetFoodBankIntake` carries `donationStandingPoints` and receipts. A *fresh* attempt built by `buildStartingState` re-seeds the catalog standing of 50 by design | `src/farmbench/engine/clock.ts:136-144`; `src/farmbench/engine/community.ts:328-345`; `src/farmbench/engine/scenario.ts:746-760` | source-verified |
| Repeatable & economical | **fail (partial)** | `respond_to_complaint` can be answered twice on one spray-drift complaint for a net standing gain; a partial donation lot can be re-gifted daily at 8 points per unit. The coop premium and equipment-return paths are bounded and sane | NSC6-01 and NSC6-05 | source-verified |

## End-to-end trace

| Trace field | Evidence |
|---|---|
| Public tool / action / schema | `respond_to_complaint` (inputs `complaintId`/`complaint_id`/`noticeId`, `neighbourId`, `kind`; schema currently requires one of `neighbourId`/`neighbour_id`/`counterpartyId`/`counterparty_id`); `donate`; `share_equipment`/`return_equipment`; `deliver_to_coop`; read tools `get_drift_risk`, `get_community` |
| Registration & availability | all listed tools in `communityToolEntries` (`TOOL_REGISTRY`), admitted; phases `M/A/E` for mutations, `*` for reads; no state `available` predicate |
| Dispatcher path | `availableToolsForState` → `validateToolArgs` → `invokeTool`; response schema runs before the handler |
| Handler | `respond_to_complaint` (`registry/community.ts:1816-1948`), `donate` (`:1415-1650`), `return_equipment` (`:1321-1414`), `deliver_to_coop` (`:516-909`), `get_community` (`:497-514`) |
| Engine mutation | `adjustNeighbourStanding` (`community.ts:553`) + `mirrorNeighbourReputation`; `commitDonation`; `deliver_to_coop` `mirrorNeighbourStanding`; `get_drift_risk`/`spray_field` mitigation path |
| Scheduler / Night caller | `communityComplaintsNight` at Night resets intake only; no standing decay/reset at year boundary |
| Persisted state / invariants | `neighbours[].standing`, `.complaints`, `.complaintRecords`; `extendedSystems.foodBank.donationStandingPoints`; `extendedSystems.communityEquipmentLoans`; `assertCommunity`, `assertFoodBankIntake`, `assertCommunityEquipmentLoans` |
| Observation / alerts | `get_community` (`communityReport`), `communityObservationBlock`, `communityAlerts`, `respond_to_complaint` response (`standingRestored`, `costCents`) |
| Ledger / NAV | response fee debits `repairs`/credits `cash`; donation and equipment return move no cash except `custom_work` fee; NAV sees `standingCents` with donated points neutralized |
| Exact source symbols | `respond_to_complaint` handler, `commitDonation`, `return_equipment`, `deliver_to_coop`, `adjustNeighbourStanding`, `communityStandingBand`, `COOP_PREMIUM_NEIGHBOUR_BAND`, `resetFoodBankIntake` |
| Evidence class | source-verified; no runtime probe |

## Traced gaps

- **NSC6-01 / NSC6-04 (High / Medium, new): the complaint-answer recovery path is both fractured and exploitable.** One drift complaint can be answered from the notice (over-restoring, default magnitude 1) and again from the orphaned record, and both calls require a `neighbourId` the alert does not provide. At `drift` event band 0.25–0.75 (`events-breadth.ts:45`) and default magnitude 1, a magnitude-0.6 complaint debits 4 standing, restores 6 through the notice and 4 more through the record. This converts the advertised recovery step into a small standing mint.
- **NSC6-05 (Medium, new): donation recovery is cheap and repeatable.** A partial gift can be re-donated on successive days (transfer id keys on day) for 8 standing each, while a single large gift gives the same 8. That lets the agent reach the `friendly` co-op premium band with near-zero produce cost.
- **NSC6-06 (Low, new): a blocked withdrawal sale names a sentence, not an action.** Recovery is still possible via `get_food_safety_status` / `manage_livestock`, but the disclosed value is not callable.
- **Year boundary is sound as a state property.** The clock increments `yearIndex` without rebuilding `state`, `resetFoodBankIntake` retains `donationStandingPoints`, and the invariant hub re-checks standing and intake bounds on reload. A fresh scored attempt does begin from the opening catalog standing by construction; the durable second-year standing claim holds only for a continuous run/resumed session, not a brand-new `buildStartingState` attempt.

## Findings referenced

- NSC6-01 (High): spray-drift notice/record id divergence (double answer / over-restore).
- NSC6-04 (Medium): `respond_to_complaint` schema requires `neighbourId`.
- NSC6-05 (Medium): quantity-blind daily re-donation of a partial lot.
- NSC6-06 (Low): prose `enablingTool` for `WITHDRAWAL_ACTIVE`.

