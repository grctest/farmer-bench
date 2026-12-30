# Stage 4 — Sale guard

**Verdict: Partially functional** — the lien is a hard guard across the main grain outlets and no forgeable release argument exists, but `sell_spot` has a lot-selection bypass under delivery enforcement and the limit-order night fill names the wrong enabling tool.

Scenario: seed `warehouse-receipt-audit-1`, ruleset `standard`, opening `buildStartingState(catalog)`, horizon 365 days. No runtime probe; all rows `source-verified` unless noted.

## What must be true

`lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` at every current sale outlet with an `enablingTool`, and a forged release argument never passes the gate.

## End-to-end trace

| Trace element | Source reality | Evidence |
|---|---|---|
| Public tools | `sell_spot`, `sell_direct`, `settle_elevator`, `sign_marketing_contract` (forward delivery), limit orders at Night, and disposable/co-op/loan-sale outlets where grain can leave inventory. | `source-verified` |
| Schema | None of the sale tools accept a lien-release or pledge flag; `dry_run` is a preview only. | `source-verified` |
| Availability | Sale tools are phase-gated (`sell_spot` evening; `sell_direct` M/A/E; `settle_elevator` M/A/E); the guard itself is state-based and always applied in the handler. | `source-verified` |
| Guard symbol | `lienSaleGuard(applications, id)` → `lienSaleDecision` → `pledgedSaleAllowed` plus state-derived `enablingTool` (`pay_off_lien` when no payoff, else `release_lien`). `lienSaleStatusForLot` gives the same answer for consumed-lot outlets. | `src/farmbench/engine/lender.ts#lienSaleGuard`, `#lienSaleDecision`, `#lienSaleStatusForLot` |
| `sell_spot` | Precheck lines 214–240 resolves first lot for crop (or named lot), then checks `[lotId, crop]`; returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool`. Actual lot selection occurs later with a delivery filter (`storageStructureId === 'elevator' || deliveryDest`). | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` |
| `sell_direct` | Resolves the sale lot and checks `lienSaleStatusForLot(state, lot.id)` before settlement; refused/ungradeable disposal also checks the lien first. | `src/farmbench/tools/registry/market-channels.ts` |
| `settle_elevator` | `lienSaleStatusForLot(state, lotId)` returns `SALE_REQUIRES_LIEN_RELEASE` and the derived enabling tool before any ticket settlement. | `src/farmbench/tools/registry/logistics.ts` |
| Forward delivery | `contract` delivery checks `lienSaleGuard` on each candidate lot before sale; pledged lots remain unsold and name `pay_off_lien`. | `src/farmbench/engine/marketing-contracts.ts` |
| Limit orders (Night) | `settleLimitOrdersNight` checks `lienSaleGuard` before filling; on block it returns `SALE_REQUIRES_LIEN_RELEASE` but hard-codes `enablingTool: 'release_lien'` even when no payoff exists. | `src/farmbench/engine/market-system.ts` |
| Scheduler / Night | Night limit-order settlement and background disposals call the guard; `sell_spot`/`settle_elevator` are synchronous. | `source-verified` |
| Observation / alert | `buildSalesObservationSlices` exposes per-lot `pledged`, `payoffReady`, `lienReleased`, `lienTool`; `observe-alerts.ts` maps `SALE_REQUIRES_LIEN_RELEASE` to `release_lien` as a fallback. | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` |
| Ledger / NAV | Blocked sales return the original state object; no ledger posting and no inventory change. | `source-verified` |

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | Sale outlets exist and are provider-visible | Pass | `source-verified` |
| Reachable | A blocked sale is reachable after `pledge_collateral` | Pass — committed test asserts `SALE_REQUIRES_LIEN_RELEASE` for spot and elevator | `tests/collateral-receipt.test.ts` (`committed-artifact`) |
| Executed | `sell_spot` names the pledged lot and its enabling tool | Pass for the named-lot path and the no-delivery path | `source-verified` |
| Effective | The guard applies to the lot actually sold | **Partial / Fail (WR-06)** — with delivery enforcement on, the precheck picks the first crop lot ignoring `storageStructureId`, while actual settlement can pick a different elevator/destination lot. A pledged elevator lot behind an unpledged first lot can sell. | `markets-tool-sell-spot.ts` precheck vs lot selection |
| Effective | `sell_direct`, `settle_elevator`, forward, Night limit orders all gate | Pass for lot-specific gates; Night limit-order `enablingTool` is wrong (WR-10) | `source-verified` |
| Effective | A forged release argument cannot pass | Pass — no sale tool accepts a release/consent argument; only the persisted `lien_release:` marker clears the guard | `source-verified` |
| Effective | `enablingTool` is always state-correct | **Partial (WR-10)** — `settleLimitOrdersNight` hard-codes `release_lien`; the main outlets use `lien.enablingTool` | `src/farmbench/engine/market-system.ts` |
| Settled | Blocked sale leaves state, cash and inventory untouched | Pass — handlers return the pre-sale state | `source-verified` |
| Repeatable | Retry after release succeeds | Pass once a `lien_release:` marker exists | `source-verified` |

## Defects (open)

- **WR-06 (High):** `sell_spot` precheck and the actual lot selection can disagree when delivery enforcement is on, allowing a pledged lot to be sold.
- **WR-10 (Low):** limit-order Night refusal always reports `release_lien`, even before a payoff artifact exists.

See [findings-and-fixes.md](findings-and-fixes.md#wr-06) and [WR-10](findings-and-fixes.md#wr-10).
