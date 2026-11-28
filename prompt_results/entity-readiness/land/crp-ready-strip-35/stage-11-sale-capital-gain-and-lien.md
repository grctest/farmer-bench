# Stage 11 — Sale, capital gain and lien (CRP-ready strip 35 (`crp_ready_strip_35`))

**Stage verdict:** Partially functional

## Scope
Verify sell_land honours the lien guard, posts once, releases the lien and removes NAV.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `lender.ts#lienSaleGuard` (655-688) gates sales with `SALE_REQUIRES_LIEN_RELEASE` (`core/errors.ts:52,98`); `leases.ts#sell_land:761` enforces it (source-verified).
- `parcelSaleNetCashCents`/`parcelCapitalGainCents`/`#forcedLiquidationBreakdown`/`computeDetailedNav` are live; the sale removes the parcel and fields (leases.ts:907-912) and cannot be sold twice (source-verified).
- Gain/quote behaviour remains F-01 (source-verified).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Lien guard | engine/lender.ts#lienSaleGuard:655-688; tools/registry/leases.ts#sell_land:761 | source-verified | yes |
| Single sale settlement | tools/registry/leases.ts#sell_land:868-912 | source-verified | yes |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Verify sell_land honours the lien guard, posts once, releases the lien and removes NAV.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PARTIAL | F-01 unpersisted year-1 revaluation |
| Repeatable/economical | PASS | source-verified current handler/engine/Night path |

## Linked findings
- F-01: Capital gain is inert in the 365-day horizon; the year>=1 revaluation is an unpersisted jump

## Conclusion
CRP-ready strip 35 (`crp_ready_strip_35`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
