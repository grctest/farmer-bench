# Stage 2 — Best and worst conditions and donation assignment

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Best conditions: sound but unsellable produce, clear traceability, food-safety compliance, positive standing. Worst: spoiled/contaminated lots, lost traceability, low standing, or a cash sale disguised as a donation. The path must read lot quality and the neighbour record before accepting, and reject unsafe/traceability-lost lots rather than silently accepting.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial | source-verified — FB-M1 alias, FB-M2 reservation |
| Effective | Partial | source-verified — alias can misroute to cash |
| Observable and recoverable | Pass | source-verified — specific codes |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Pass (structure) | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `donate` generated mutation schema admits `neighbourId`/`neighbour_id`/`recipient`, `product`/`productId`/`product_id`, `lotId`/`lot_id`, `quantity`/`qty`, `amountCents`/`amount_cents`/`amount`, `actingAs`/`operator`/`operatorId` (`input-schema-fallbacks.ts#COMMUNITY_COUNTERPARTY_ARG_KEYS:46-62`, `#COMMON_TOOL_ARG_KEYS`, `registry.ts#REQUIRED_TOOL_ARGS.donate:494`).
- **Registration and availability predicate.** Single `community` entry at order 87, phase `M/A/E`, no availability predicate.
- **Handler.** `tools/registry/community.ts#donate`: resolves neighbour (`findNeighbour`), reads `product = stringArg(input,'product')` (line 1404, **FB-M1**), resolves lot (`resolveDonationLot`, line 1419), checks quantity integer (1411), `donationPreconditions` (1435), `disposeRefusedLotForDonation` (1442), intake capacity (1452), safety gate (1467), then inventory debit and `commitDonation` (1498). Worst-condition cash branch at 1526–1590.
- **Engine mutation.** Product: `lot.quantity -= quantity`, pro-rata `valueCents` reduction (1482–1497); no `postLedgerEntry`. Cash: `applyCashLedger` debits `charity`, credits `cash` (1574–1580). Standing via `commitDonation` → `mirrorNeighbourStanding`.
- **Scheduler/Night caller.** None at call time; Night resets intake only.
- **Persisted state and invariants.** `FoodBankIntakeState` receipts/standing points; `assertFoodBankIntake` (`invariants-community.ts:75-136`).
- **Observation/alert.** Before the call: `get_community` lot/standing, `get_food_safety_status`; on failure: `UNSOUND_LOT`, `TRACEABILITY_INCOMPLETE`, `RESIDUE_HOLD_ACTIVE`, `INVALID_COUNTERPARTY`, `NO_AUTHORITY`, `INTAKE_CAPACITY_EXCEEDED` with enabling tools.
- **Ledger/NAV settlement.** No cash/receivable for product; standing gain NAV-neutralized (`scoring.ts:629-653`).
- **Exact source symbols.** `tools/registry/community.ts#donate`, `#donationPreconditions`, `#commitDonation`, `#disposeRefusedLotForDonation`; `engine/community.ts#resolveDonationLot`, `#deriveDonationTransferId`; `engine/food-safety.ts#lotConsumptionBlock`, `#lotGradeHoldQuarantineBlock`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Handler reads neighbour record and lot quality before accepting | source-verified | `donate` lines 1400–1419, 1467–1481 | Confirmed |
| Unsafe/traceability-lost lot rejected | source-verified | `#lotConsumptionBlock` 892–940; `neighbourSaleBlock` 372–440 | Confirmed |
| Cash sale cannot be disguised as product gift | source-verified | product branch only mutates inventory; cash branch only mutates cash; no `buildSettlementTicket` in `donate` | Confirmed |
| Schema-admitted `productId` honoured | source-verified | schema lists alias; handler reads only `product` (line 1404); `normalizeToolArgKeys` maps `product_id→productId` only | **FB-M1** |
| Lot committed elsewhere cannot be donated | source-verified | reservation helpers have no `donate` caller | **FB-M2** |

## Findings

FB-M1 (High), FB-M2 (High) — see [findings-and-fixes.md](findings-and-fixes.md) for exact fixes and positive/negative regressions.

## Verdict

**Partially functional.** Safety and counterparty gates are real and state-derived; the alias and reservation disconnects let a well-meaning call misroute or double-commit a lot. Runtime not re-probed.
