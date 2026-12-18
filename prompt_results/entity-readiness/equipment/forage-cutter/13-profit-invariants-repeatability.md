# Stage 13: Profit, invariants and repeatability

**Stage verdict: Not verifiable.** Evidence classes: **source-verified**, **committed-artifact**, **historical**. No runtime probe; no fixed-seed 365-day run executed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS (static) | All acquisition, operation, service, repair, lay-up and resale tools are registered and provider-visible. |
| Reachable | PASS (static) | Availability predicates and enabling tools are present; default opening has a 75 hp tractor and no cutter. |
| Executed | NOT VERIFIED | No dispatcher probe was authorized; no runtime success claimed. |
| Effective | PARTIAL (static) | Cost and quality variables are state-derived and persisted; mower-setting consequence is dead (stage 5). |
| Observable and recoverable | PASS (static) | Alerts, deadlines, status tools and codes name the next enabling tool. |
| Settled and durable | PASS (static) | Double-entry ledger, once-keys, post-invoke invariants, scoring asset/proceeds exclusivity. |
| Repeatable and economical | NOT VERIFIED | No second-season replay; technical support and economic viability reported separately below. |

## Complete trace / reconciliation skeleton

A source-derived 365-day reconciliation path exists but was **not executed**:

1. Buy or lease `forage_cutter` (1,200,000¢ / 630,000¢ used / 27,000¢ per month) with the 7-day lead (`registry/machinery.ts#buy_machine`/`lease_machine`).
2. Diesel at `120 + 15`¢/L with 2%/5% bulk tiers and 5 L reserve (`fuel-pricing.ts`, `machinery.ts#machineFuelBurnL`); attach 0.5 h and travel accrual from catalog capacity.
3. Service at 100 h / 500 km (`runScheduledMaintenance`), repairs at the condition-gain quote (`machineRepairQuote`), lay-up at 8,500¢ (`lay_up_machine`), cold exposure capped at 8%/night and 6 nights/year.
4. Early-cut 1.08 decaying to 0.75, rain ×0.85 (`harvest.ts#foragePriceFactor`), cover N via `terminateIntercrop`, quality booked into bale lots (`forage.ts#baleForage`).
5. Resale/auction with 3% + 15,000¢ transport, 4%/yr depreciation (0.4 floor), ±10% noise, 7,500¢ relist (`machinery.ts#auctionSettlement`/`auctionRealisedGrossCents`).
6. Scoring counts the machine's `resaleValueCents` while held or cash after sale, never both (`scoring.ts` line 780).

## Technical support (separate result)

**Partially supported.** Every cutter lifecycle seam is source-wired: identity, acquisition, scope-gated work, weather-conditioned wear/fuel, service, repair, lay-up/cold-start, forage quality, storage capacity and resale/auction. Two defects remain open (one High mower-setting dead seam, one Medium storage-gate placement), so "fully functional" is not claimed. Invariants and snapshots are checked post-invoke and at tick/phase/year boundaries in source (`dispatcher.ts#assertStateInvariants`, `state/invariants.ts`), but no run demonstrates they survive a live 365-day sequence.

## Economic viability (separate result)

**Not established.** Source arithmetic shows:
- early-cut premium 1.08 and rain haircut 0.85 are real and consumed by bale settlement;
- a new cutter's 1,200,000¢ capital and 27,000¢/month lease are charged through the ledger;
- a used cutter minted at condition 58 / 2,000 h carries ~261,000¢ NAV from day 0 (`1,200,000 × 0.58 × (1−0.4−0.1) × 0.75`), i.e. a loss-making resale basis **by design** — not a mint and not proof of profitability.

Neither the shipped reference artifacts (committed-artifact / historical) nor any single seed — including seed 1 — establishes this cutter's profitability, and no seed-42 run was executed. Repeatability across a second season (condition, hours, service, cutting memory, forage quality) is therefore unverified.

## Findings

No stage-specific finding beyond the pack-wide items in [findings-and-fixes.md](findings-and-fixes.md) and the verification limits. Back to the [pack index](README.md).
