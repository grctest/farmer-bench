# Stage 02 — Acquisition and tenure (hill_quarter_160)
**Stage verdict:** Partially functional
## Scope
Trace buy_land/sell_land, closing costs, cost basis, gain, mortgage and NAV.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `leases.ts#buy_land` prices from `parcel.purchase_price_cents_per_acre`, applies `parcelClosingCostsCents` at PARCEL_CLOSING_COST_PCT=2 (parcel-transfers.ts:13,65-70) and flips tenure to `owned` with marketValueCents=total (leases.ts:580-655) (source-verified).
- Financed buys write mortgageBalanceCents and a term_loan credit (leases.ts:603-654); the down payment is caller-supplied `amountCents` with no published LTV floor (F-02) (source-verified).
- Owned parcels contribute market value in scoring.ts while leased parcels contribute contracted rent through lease rent Night passes (finance/obligations-night.ts#leaseRentNight) (source-verified).
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Buy derives price/closing | tools/registry/leases.ts#buy_land:556-654; parcel-transfers.ts#parcelClosingCostsCents | source-verified | yes |
| Mortgage writer present but caller-sized | leases.ts:582-654 | source-verified | F-02 |
| Owned value in NAV | engine/scoring.ts | source-verified | yes |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Trace buy_land/sell_land, closing costs, cost basis, gain, mortgage and NAV.
## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Reachable | PARTIAL | financed down payment is caller-sized (F-02) |
| Executed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Effective | PASS | registry and schema covered by the shared land/lease/auction groups |
| Observable/recoverable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Settled/durable | PASS | registry and schema covered by the shared land/lease/auction groups |
| Repeatable/economical | PASS | registry and schema covered by the shared land/lease/auction groups |
## Linked findings
- F-01: Capital gain is inert within the 365-day horizon; the year>=1 revaluation is an unpersisted jump
- F-02: Financed purchase lets the caller pick the down payment with no published LTV or lender gate
- F-03: Land-rights helpers are live only as advisory read quotes, not settlement
- F-04: Rotation-quality helper chain has no live caller
- F-05: Zone roll-up factor is published in a read view but is not itself a settlement input
## Conclusion
hill_quarter_160: Partially functional. Claims above are source-verified or committed-artifact only; no dispatcher path was re-probed in this pack.
