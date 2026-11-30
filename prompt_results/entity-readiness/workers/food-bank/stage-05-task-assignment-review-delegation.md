# Stage 5 — Task assignment, review and delegation

## Claim under audit

Do `donate`/`trade_with_neighbour` validate neighbour, lot and quantity before mutating inventory, is `ORG_OWNER_ID` binding, do rejections roll back, and can a gift be relabelled as a sale?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/community.ts#donationPreconditions:167-209` | source-verified | kind, authority, phase, replay checks before mutation |
| `tools/registry/community.ts:184-191` | source-verified | `actingAs` defaults to owner; `canSupervise` skipped for owner |
| `tools/registry/community.ts:1232-1250` | source-verified | lot id/quantity validated before debit |
| `engine/community.ts#deriveDonationTransferId:248+` | source-verified | source id (lot or 'cash') binds the receipt |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Executed | `donate` | preconditions gate | reject before inventory mutation | n/a | no partial state | specific code + enablingTool | no standing on reject | `community.ts:1244-1280` | source-verified |
| Delegation | `donate {actingAs}` | owner default | owner bypasses supervision | n/a | — | — | authority vacuous | `community.ts:184-191` | source-verified (gap) |
| Separation | sale vs gift | separate tools | sale never calls `commitDonation` | n/a | receipts distinct | — | — | `community.ts:720-760` vs `:1200+` | source-verified |

## Verdict

**Partially functional.** Validation and rollback are real; owner-by-default authority is caller-declared (**FB-03**), and a cash sale can still be routed to the food bank (**FB-01**). Runtime not re-probed.

## Regression scenarios

Positive: an authorised delegate with a supervision record donates a sound lot. Negative: omitted `actingAs` must be rejected after FB-03; relabelling a gift as a sale must not mint cash.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT`, `TOWN_DONATION_MAX_DISTANCE_KM`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
