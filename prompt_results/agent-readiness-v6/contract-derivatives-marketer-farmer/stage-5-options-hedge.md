# Stage 5: Options hedge — contract-derivatives-marketer-farmer

## Stage verdict

Partially functional (engine-marked settlement real; no physical-hedge gate — source-verified)

## Scope

`open_option`/`settle_option`/`get_options`: catalog contract/side/quantity/strike, premium, short margin, intrinsic/time value, exercise/expiry, margin release, Night mark/margin calls and caller-override rejection.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `open_option`, `settle_option` (`options`, `*`) and `get_options` read — registered entries | source-verified |
| Provider schema / fallback / aliases | Handlers read `contractId`, `side`, `quantity`, `strikeCentsPerUnit`, `positionId`, `expiresDay`; `underlyingPriceCents`/`exercise` are ignored on settle | source-verified |
| Dispatcher validation | Phase/rules apply; `UNKNOWN_CONTRACT`/`UNKNOWN_POSITION` and `INSUFFICIENT_FUNDS` are typed rejections; ids mirrored at dispatch | source-verified |
| Handler | `advanced-systems.ts#open_option#settle_option` → `openOptionPosition`, `settleOptionPosition`, `optionSettlementCashFlowCents` | source-verified |
| Engine mutation | `openOptionPosition` derives premium from `optionPremiumCentsPerUnit`, margin from `optionMarginCents`; `settle_option` marks with `marketPrice` and releases margin once | source-verified |
| Scheduler / Night caller | `market-system.ts#markOptionsToMarket` and `#postOptionMarginCalls` run in the Night market pass; `futuresSettlementEntries` handles forced close | source-verified |
| Persisted state / invariants | `state.options.positions` bounded; `positionId` defaults engine-side; a settled position cannot be settled twice | source-verified |
| Observation / alert | `get_options` and `buildObservation.sales.marketPositions` publish marks, margin and unrealized P&L with enabling tools | source-verified |
| Ledger / NAV / scoring | Premium/margin/settlement post balanced `marketing`/`cash`/`margin` entries; NAV includes `futuresMarginAssetCents` and cash | source-verified |

## Positive path

A short put opens with catalog premium and margin, is marked nightly, and settles at engine price with margin released and P&L posted once; caller `underlyingPriceCents`/`exercise` appear in `ignoredArgs`.

## Negative / guard path

Insufficient cash rejects with no ledger change; an unknown position returns `UNKNOWN_POSITION`; a second settle on a settled position cannot re-post. No physical-grain check is performed (M-35-1).

## Exact source citations

- src/farmbench/tools/registry/advanced-systems.ts#open_option#settle_option
- src/farmbench/engine/options.ts#openOptionPosition#settleOptionPosition#optionPremiumCentsPerUnit#optionMarginCents
- src/farmbench/engine/market-system.ts#markOptionsToMarket#postOptionMarginCalls

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-35-1 (Medium)** — Naked options are reachable without physical exposure.
