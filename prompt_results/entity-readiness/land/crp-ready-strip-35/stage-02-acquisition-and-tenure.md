# Stage 02 — Acquisition and tenure (CRP-ready strip 35 (`crp_ready_strip_35`))

**Stage verdict:** Partially functional

## Scope
Trace buy_land/sell_land economics and the tenure flip; confirm cash/NAV/mortgage post once.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `parcel-transfers.ts#parcelClosingCostsCents` (2%, line 13/65-70), `#parcelCostBasisCents` (93-116), `#parcelCapitalGainCents` (74-85), `#parcelSaleQuoteCents` (118-127), `#parcelSaleNetCashCents` (129-134) are live (source-verified).
- `leases.ts#buy_land` flips tenure to owned and records `marketValueCents` (653); `sell_land` quotes via `revaluedLandQuoteCents` (833), computes gain (861-864), posts one ledger (868-898) and removes the parcel (907-912) (source-verified).
- Caller pricing is rejected and echoed in `ignoredArgs` (927-932) (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Buy/sell helpers live | engine/parcel-transfers.ts#parcelClosingCostsCents/#parcelCostBasisCents/#parcelCapitalGainCents/#parcelSaleNetCashCents | source-verified | yes |
| Tenure flip + single ledger | tools/registry/leases.ts#buy_land:647-679; #sell_land:833-912 | source-verified | yes |
| Caller price ignored | tools/registry/leases.ts#sell_land:927-932 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Trace buy_land/sell_land economics and the tenure flip; confirm cash/NAV/mortgage post once.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | PARTIAL | F-01 same-season gain is zero; F-02 LTV gap |

## Linked findings
- F-01: Capital gain is inert in the 365-day horizon; the year>=1 revaluation is an unpersisted jump
- F-02: Financed purchase lets the caller pick the down payment with no published LTV or lender gate

## Conclusion
CRP-ready strip 35 (`crp_ready_strip_35`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
