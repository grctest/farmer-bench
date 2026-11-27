# Stage 11 — Sale, capital gain and lien (hill_quarter_160)
**Stage verdict:** Partially functional
## Scope
Trace lien guard, quote/basis/gain, net cash, NAV removal and idempotence.
Frame: Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (read directly from current `src/`), **committed-artifact** (catalog/JSON data read from disk), **runtime-probed** (none in this pack), **historical** (CHANGELOG / prior dated audit folders). Fixed frame declared for orientation only: catalog opening (`yearIndex:0, day:1` per `engine/clock.ts#initialClock`), four phases, 365-day horizon; no seed evidence was used, so no runtime success is claimed.
## Claim verification
- `leases.ts#sell_land` calls `lienSaleGuard` and returns SALE_REQUIRES_LIEN_RELEASE with enablingTool release_lien (lines 754-768) (source-verified).
- Quote = `parcelSaleQuoteCents`/`revaluedLandQuoteCents`, basis = `parcelCostBasisCents`, gain = `parcelCapitalGainCents` floored at zero (parcel-transfers.ts:65-134; leases.ts:832-866) (source-verified).
- Ledger posts cash debit, fees, land credit and one other_income gain; parcel and its fields are removed after a single posting (leases.ts:868-914) (source-verified).
- A second sale of the same id returns UNKNOWN_PARCEL (line 751) (source-verified). F-01 qualifies the gain magnitude and horizon.
## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Lien guard | tools/registry/leases.ts:754-768 | source-verified | yes |
| Gain/quote/basis | leases.ts:832-866; parcel-transfers.ts | source-verified | F-01 |
## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `exportToolSchemas`/`providerVisibleTools` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
Stage-specific path: Trace lien guard, quote/basis/gain, net cash, NAV removal and idempotence.
## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | registry and schema covered by the shared land/lease/auction groups |
| Reachable | PASS | registry and schema covered by the shared land/lease/auction groups |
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
