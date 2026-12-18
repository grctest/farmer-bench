# Stage 5: Settlement

Verdict: **Partially functional** · Evidence class: **source-verified** (static; no runtime probe)

## Persona / evidence frame

Seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). No runtime observation is claimed.

## Complete trace

| Aspect | Current-source evidence | Exact source symbol |
|---|---|---|
| Public tool | `settle_elevator` (haul → schedule → settle), `sell_spot`, `settle_specialty_contract`, plus co-op / community delivery. | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` (`name: 'settle_elevator'` at `:1406`, `haul_load` at `:946`, `schedule_delivery` at `:1298`); `markets-specialty.ts:807` |
| Handler | Elevator handler computes grade discount, shrink, moisture disposition and the drying-fee credit from persisted lot state, then builds a line-item ticket and persists a replay-keyed receipt. | `logistics.ts:1636-1682`, `:1741-1765`, `:1930`, `:1995-2001`, `:2114-2116` |
| Mutation | `buildSettlementTicket` prices the persisted grade/moisture once; `persistElevatorSettlement` writes one receipt row per payment; lot quantity is consumed once. | `src/farmbench/engine/elevator.ts#buildSettlementTicket` (`:922`), `#persistElevatorSettlement` (`:1237`), `#elevatorSettlementTicketId` (`:1215`) |
| Night caller | No Night sale; settlement is on-demand. Year-boundary durability is via persisted settlement receipts and NAV recalculation. | `logistics.ts:1406`; `src/farmbench/engine/scoring.ts#computeNav` (`:1032`) |
| Observation | `ScaleTicket` and ticket line items (gross, shrink, drying, grade discount, dockage, freight, handling, net) returned and reconciled. | `src/farmbench/engine/elevator.ts#ScaleTicket`; `#buildSettlementTicket` (`:906-914`) |
| Ledger effect | Cash/income posted once via the state-derived receipt key; grade discounts are the rate-based `gradeDiscountFromPriceCents`. | `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` (`:384`); `logistics.ts:2114-2116` |
| Exact source symbol | NAV counts the inventory lot once through `collectRawSums` (`sum lot.valueCents`); a sale removes the lot and posts cash. | `src/farmbench/engine/scoring.ts:771-779` |

## Gate matrix

| Gate | Status | Evidence | Symbol |
|---|---|---|---|
| Exposed | Pass | Elevator and specialty settlement tools are registered | `logistics.ts#logisticsToolEntries`; `markets-specialty.ts:807` |
| Reachable | Pass | Requires a real load/lot, same-day booking and per-destination receiving capacity | `lat.md/marketing-channels.md#Elevator and freight`; `logistics.ts#remainingReceivingBu` |
| Executed | Pass | `buildSettlementTicket` prices persisted grade/moisture; receipt replay key derived from lot + day + work order | `elevator.ts:922`, `:1215`, `:1237` |
| Effective | **Partial** | Grade discounts are rate-based and refused lots fall back through `contaminationDowngrade`; but the specialty ticket is priced without the shared effective-grade/hold gate (F-01), and the already-paid drying credit is elevator-only (F-02). | `market-sale-paths.ts:384`; `markets-specialty.ts:1259-1299`; `logistics.ts:1646-1663` |
| Observable and recoverable | Pass | Line items reconcile to net; a retry echoing lot or receipt id is refused | `elevator.ts#buildSettlementTicket`; `#elevatorSettlementTicketId` |
| Settled and durable | Pass | One receipt row per payment, buyer standing moved once; NAV recomputes from persisted state across the year boundary | `elevator.ts:1237-1244`; `scoring.ts:771-779` |
| Repeatable and economical | **Partial** | Drying fee is charged once per batch (`dryerBatchOnceKey`), but the *credit* of the already-paid fee is applied only at the elevator outlet, so the same dried lot nets differently by channel (F-02). | `drying.ts#dryerBatchOnceKey`; `logistics.ts:1646-1663`; `markets-tool-sell-spot.ts:543-556` |

## Trace notes

- **Source-verified:** `buildSettlementTicket` is a pure line-item builder — gross and every deduction are named and the net is their exact sum; it does not invent a price (`elevator.ts:922-999`).
- **Source-verified:** the elevator handler computes `dryingFeeAlreadyPaidCents` from `lot.dryingFeePaidCents` and subtracts it from the raw moisture-based fee so a lot dried on-farm is not billed twice at the elevator (`logistics.ts:1643-1663`).
- **Source-verified (F-02):** `sell_spot` computes its drying fee from moisture above the gate (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:531-556`) and never reads `dryingFeePaidCents`; no credit exists outside `logistics.ts`. A lot dried on-farm but still above the elevator gate therefore pays the moisture fee again at `sell_spot` but not at `settle_elevator` — the same lot prices differently by outlet choice.
- **Source-verified (F-01 shared):** because the specialty outlet settles without the shared gate, its ticket can exceed the value the other outlets would allow for the same lot.
- **Source-verified:** NAV's inventory bucket sums each lot's `valueCents` once (`scoring.ts:771-779`); a completed sale consumes the lot and posts cash once, so NAV does not double-count the lot.

## Findings

**F-01 (High, shared)** and **F-02 (Medium, this stage)**. See [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

- `elevatorSettlementTicketId` / `persistElevatorSettlement` still stamp one gate-bound receipt — re-verified at `elevator.ts:1215` and `:1237`. Not re-reported as open.
- No change to the drying-fee credit since the prior audit: the `dryingFeeAlreadyPaidCents` credit still appears only in `logistics.ts`; re-verified by repository-wide search. F-02 is re-reported as open.
