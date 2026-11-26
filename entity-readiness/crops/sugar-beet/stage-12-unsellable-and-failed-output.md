# Stage 12 — Unsellable and failed output

**Stage verdict: Partially functional.** Failed/gated lots degrade to a priced fallback
or a hard stop rather than minting cash; the grade downgrade and double-sale guards are
real. The coop fallback factor is invisible to the agent and there is no dedicated
"rejected at delivery → feed diversion" tool for sugar beets.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate(s) |
|---|---|---|---|
| Coop gate fallback 0.8 | `timing-curves.ts#contractSettlementMode:813`, `#CONTRACT_FALLBACK_FACTOR:822`; `crop-completion.ts:952-955,1141` | source-verified | Effective (invisible) |
| Grade downgrade US No.2/sample | `crop-quality.ts#sugarBeetQuality:163-168`; `GRADE_DISCOUNTS` in `market-sale-paths.ts:22-37` | source-verified | Effective |
| Clamp freeze/overlong → rot/grade loss | `advanceStoredCropQuality:465-511`, `regradedRootGrade:1376-1393` | source-verified | Effective (partial per SB-03) |
| Rejected delivery / no cash mint | `sellSpotLot` validates `paidQuantity ≤ quantity`, lot existence, positive price; `assertSaleAmounts` (`markets.ts:674`); `sale` posts from settled price only | source-verified | Effective |
| No double sale | lot quantity consumed once by `sellSpotLot`; `assertStateInvariants` uniqueness/safe-integer sweeps | source-verified | Settled |
| Feed diversion outlet | `feed` grade discount `market-sale-paths.ts:31`; spot fallback documented `timing-curves.ts:804-809` | source-verified | Partial |
| Hard stop when nothing saleable | `sell_spot` returns `INVALID_SALE` when no quote (`markets-tool-sell-spot.ts:152-158`); zero-quantity lots filtered (`crop-quality.ts:510`) | source-verified | Recoverable |

## Full trace

- **Public tool / action + schema**: `sell_spot` (`markets`, `E`, args include `lotId`, `qty`, `scheduleHaul`), `sell_direct` (`market-channels`), `store_root_crop` (`storage`), `get_contract_settlement` (`quotes`, read-only).
- **Registration / availability predicate**: single registrations; `sell_spot` phase E; contract tools in `markets.ts`.
- **Handler**: `contractSettlementMode` decides 1 vs 0.8 at harvest; sale handlers validate lot/quantity/price; rejected calls return specific codes without state change.
- **Engine mutation**: lot created with 0.8-embedded book value when no open contract; sale consumes lot and posts cash; overlong clamp regrades and shrinks lot.
- **Scheduler / Night caller**: Night collections and clamp decay as above.
- **Persisted state + invariants**: ledger balanced; lot quantities safe integers; unique IDs; `assertStateInvariants` runs on every tick and persisted read.
- **Observation / alert**: no alert about the 0.8 factor (SB-11); `rootHoldingAlerts` for overlong clamp.
- **Ledger / NAV settlement**: no money mint; rejected sale leaves cash unchanged.
- **Evidence class**: source-verified.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass |  |
| Reachable | Pass |  |
| Executed | Pass |  |
| Effective | **Partial** | Fallback real but hidden; no condition-specific feed-diversion tool (SB-11, SB-03). |
| Observable/recoverable | **Partial** | Specific rejection codes; fallback not disclosed. |
| Settled/durable | Pass |  |
| Repeatable/economical | Pass (tech) |  |

Findings: **SB-11** (primary), **SB-03** (clamp conditions), **SB-08** (`elevatorSettlementCents` legacy lookup is not the settlement path).
