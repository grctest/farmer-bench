# Stage 11: Failure modes and recovery

**Stage verdict: Partially functional.** Most refusals are specific, non-destructive and name an enabling tool, but two configure rejections escape the registered code set and become `HARNESS_ERROR`, and a couple of recovery hints are inaccurate. Evidence classes: **source-verified**; no **runtime-probed** claim.

## Fixed configuration reasoned about

Seed `ut75-audit-2026`; ruleset `realism_v1`; canonical opening; horizon 365 days / 1,460 ticks. No runtime probe.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | All recovery tools registered once. |
| Reachable | PASS | Each failure can be reached from ordinary state (grounded, dry, frozen, overdue, missing parts, lien, over-tier). |
| Executed | PASS | Handlers return the listed codes before or instead of mutation. |
| Effective | PARTIAL | Recovery tools genuinely clear most states; configure code gap misclassifies a domain mistake as a harness fault. |
| Observable and recoverable | PARTIAL | Specific codes with enabling tools for most; `WRONG_ATTACHMENT`/`LOADER_OVERLOAD` are unregistered; `schedule_maintenance` can refuse after a breakdown. |
| Settled and durable | PASS | Rejections return the original state; no partial postings observed in these paths. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

| Field | Detail |
|---|---|
| Tool/action and exact schema | The machinery group (`machineryToolEntries`, `repairToolEntries`, `auctionToolEntries`), `fieldWorkToolEntries`, `schedulerToolEntries`. |
| Registration and availability predicate | One registration per name; no availability predicate for machinery; `hire_contractor` external-labour gate. |
| Handler | Inline invokes in `src/farmbench/tools/registry/machinery*.ts`, `src/farmbench/tools/registry-work-order-activation.ts`, `src/farmbench/engine/scheduler/machine-capability.ts`. |
| Engine mutation | Rejection branches return `{ state, code, data }` with the original state; some intentionally commit a consequence (REI override injury, stewardship fine for saved trait seed) before returning. |
| Scheduler/Night caller | `src/farmbench/runner/dispatcher.ts#invokeToolCore` classifies thrown errors and unregistered handler codes. |
| Persisted state and invariants | A rejected call leaves the state reference unchanged except the documented consequence writes; the dispatcher commits only the returned state. |
| Observation | Result code + `data` (reason, enabling tool, `ignoredArgs`); observation maps pause reasons to tools. |
| Ledger/NAV settlement | No posting on a rejection (except documented penalties). |
| Exact source symbols | `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`, `#DOMAIN_REJECTION_CODES`, `#isKnownToolCode`, `#requireToolResultCode`; `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/engine/machinery.ts#checkMachineConfigure`; `src/farmbench/engine/application-constraints.ts#WRONG_ATTACHMENT_CODE`, `#LOADER_OVERLOAD_CODE`. |
| Evidence class | Source-verified. |

## Failure inventory for the utility tractor

| Failure | Code | Leaves state? | Actionable next tool | Evidence |
|---|---|---|---|---|
| Breakdown | order pause `machine breakdown` | Machine `outOfService`, `readyTick` | `repair_machine`, then `activate_work_order` | Source-verified |
| Empty tank | pause `machine refuel — tank dry` | Tank at reserve | `refuel` | Source-verified |
| Fuel at reserve on bind | `FUEL_EMPTY` / `FUEL_RESERVE_INSUFFICIENT` | No | `refuel` | Source-verified |
| Grounded field (frozen) | `FROZEN_GROUND` / pause `frozen_ground` | No | `get_field_status`, `advance_one_day`, `trafficOverride` | Source-verified |
| Cold start refusal | `COLD_START_REFUSED` | No | `refuel` with winter grade | Source-verified |
| Overdue calibration | Not a binding refusal; priced debit | Fuel uplift / stand penalty | `calibrate_equipment` | Source-verified |
| Missing parts | `PARTS_UNAVAILABLE` | No | `manage_shop order_parts` | Source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | No | `pay_off_lien` then `release_lien` (machinery hint says `release_lien`) | Source-verified |
| Rejected configure (power) | `IMPLEMENT_INCOMPATIBLE` | No | `configure_machine` with a smaller implement / bigger tractor | Source-verified |
| Rejected configure (loader) | `WRONG_ATTACHMENT` or `LOADER_OVERLOAD` - **unregistered** | No | none; dispatcher converts to `HARNESS_ERROR` | Source-verified (UT-M4) |
| Grounded machine | `MACHINE_OUT_OF_SERVICE` | No | `repair_machine` | Source-verified |
| Not delivered | `MACHINE_NOT_DELIVERED` | No | `buy_machine` / wait |
| Laid up | `MACHINE_LAID_UP` | No | `unlay_machine` / `draw_machine_from_layup` |
| Service overdue | `DUE_SERVICE` | No | `schedule_maintenance` |
| Over-tier purchase | `TIER_NOT_QUALIFIED` | No | `manage_workforce action:certify` |
| Duplicate machine | `DUPLICATE_EQUIPMENT` | No | `sell_machine` |
| Auction reserve failed | `OK` with `sold: false`, listing `not_sold` | Listing + 7,500c fee | `relist_machine_auction` |
| Auction replay | `AUCTION_CLOSED` / `NEEDS_RELIST` / `AUCTION_STATE` | No | relist or ignore |
| Leased sale | `LEASED_MACHINE` | No | `terminate_lease` (land lease) / wait for expiry |

## Entity-specific checks

- **Rollback.** The buy/lease/refuel/repair/lay-up handlers build the full next state and post only after every gate; refused calls return the input state reference. Documented exceptions commit a consequence by design: an REI supervisor override records the violation and injury, and a saved-trait seed planting posts the stewardship fine before returning `LICENSE_REQUIRED`.
- **Harness safety.** The unregistered-code path is the one real harness hazard: `invokeToolCore` checks `isKnownToolCode(result.code)` and converts an unknown handler code into a rejected `HARNESS_ERROR` envelope and a recorded harness error. A correctable attachment mistake should never land there (UT-M4).
- **Recovery hints.** `sell_machine`'s lien refusal always names `release_lien`, even before a payoff is posted; the shared `lienSaleStatusFor` distinguishes `pay_off_lien` first. The grounded notice names `schedule_maintenance`, which refuses with `SERVICE_NOT_DUE` unless the service interval is actually crossed (UT-M7).

## Findings

- UT-M4 (unregistered configure codes → HARNESS_ERROR), UT-M7 (recovery hint/downtime) - see [findings-and-fixes.md](findings-and-fixes.md).
