# Verification

Re-audit on 2026-12-29 against the current `src/` and `lat.md/` tree for `prompts/plan-prompt/finance-09-warehouse-receipt.md`. No dispatcher probe, `bun test`, full check chain or model provider was run.

## Scenario record

| Field | Value |
|---|---|
| Seed | `warehouse-receipt-audit-1` (fixed) |
| Ruleset / configId | `standard` |
| Opening scenario | `buildStartingState(catalog)` (year 0, day 1, morning) |
| Horizon | 365 days / 4 phases per day |
| Opening inventory | `L-001` diesel, `L-002` layer-ration, `L-003` straw-bedding, `L-004` spare-parts (no grain) |
| Runtime status | **Not re-probed** |

## Evidence classes used

- `source-verified` — read directly from `src/` and `lat.md/` in this pass; arithmetic implications derived from source.
- `committed-artifact` — assertions in committed tests under `tests/` were read as evidence of intended coverage, not executed here.
- `runtime-probed` — none (no fixed-seed public-dispatcher probe was authorized).
- `historical` — prior finding IDs (WR-01..WR-04) were cross-checked against current source rather than assumed.

## Source-anchor re-derivation

| Anchor | Present | Exported | Behaviour confirmed in current source |
|---|---|---|---|
| `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX` | yes | yes | `warehouse_receipt:` marker |
| `#warehouseReceiptKey` / `#hasWarehouseReceipt` | yes | yes | lot-id keyed lookup |
| `#recordWarehouseReceipt` | yes | yes | existence check only; no grain predicate (WR-05) |
| `#eligibleCollateralFromState` | yes | yes | receipt-gated, excludes pledged; no product gate (WR-05) |
| `#collateralAdvanceCents` | yes | yes | 60% advance via `COLLATERAL_ADVANCE_PCT` |
| `#COLLATERAL_PLEDGE_PREFIX` | yes | yes | `collateral_pledge:` marker |
| `#recordCollateralPledge` | yes | yes | idempotent; `isCollateralPledged` ignores release (WR-08) |
| `#resolveCollateralValueCents` | yes | yes | requires live receipt for lots; state-derived |
| `#lienSaleGuard` / `#lienSaleDecision` | yes | yes | adds state-derived `enablingTool` |
| `#lienSaleStatusForLot` | yes | yes | shared lot query for sale outlets |
| `#pledgedSaleAllowed` | yes | yes | base predicate; enabling tool added by `lienSaleDecision` |
| `#recordLienRelease` / `#hasLienRelease` | yes | yes | requires `hasLienPayoff`; idempotent |
| `src/farmbench/engine/credit.ts#pledgedCollateralValueCents` | yes | yes | excludes `lien_release:` ids |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | `collectRawSums` prices inventory once |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | hub; no collateral-marker checks (WR-12) |
| `src/farmbench/tools/registry/finance-credit.ts#record_warehouse_receipt` | yes | n/a | registered, provider-visible, M/A/E |
| `finance-credit.ts#pledge_collateral` / `#release_lien` / `#pay_off_lien` | yes | n/a | registered, provider-visible, M/A/E |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` | yes | n/a | lien precheck vs lot selection mismatch (WR-06) |
| `src/farmbench/engine/observe.ts#lenderObservation` | yes | no | pledged/paid/released readout; absent pre-pledge (WR-09) |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | yes | yes | per-lot `lienTool` |
| `src/farmbench/tools/registry/finance.ts#get_lender_status` | yes | n/a | borrowing base, pledged collateral |

`source-derived arithmetic` (no probe): `L-001` diesel `valueCents = 120000`; receipted → `grainWithReceiptsCents = 120000`; `collateralAdvanceCents = round(120000 × 0.6) = 72000`. This is the WR-05 exposure.

## Design-doc checks

| Reference | Resolved | Note |
|---|---|---|
| `lat.md/finance.md` | yes | lender/collateral narrative present; no warehouse receipt |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes | `ADVANCE_RATE_PCT`, line due day |
| `lat.md/marketing-channels.md#Forward contracts and collections` | yes | forward delivery lien guard |
| `lat.md/scoring.md` | yes | LC-16: pledge leaves NAV unchanged; one inventory mark |
| `lat.md/invariants.md` | yes | hub description; no collateral-marker invariant |
| `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/tool-plumbing.md` | yes | no `record_warehouse_receipt` reference (WR-11) |
| Root `README.md`, `CHANGELOG.md` | yes | no warehouse-receipt entry |

## Runtime status and limitations

- A fixed-seed public-dispatcher run was **not** authorized, so no end-to-end 365-day terminal run was attempted.
- Availability/schema facts (M/A/E phases, provider-visible, exported properties) were obtained from read-only registry construction, not from dispatching player calls.
- Committed tests `tests/collateral-receipt.test.ts` and `tests/unit/engine/finance-credit-chunk24.test.ts` cover receipt gating, spot/elevator lien blocks and the pledge→payoff→release sequence; they were read, not run.
- No source, test, catalog, config or `lat.md/` file was modified.

## Verdict summary

- **Overall:** Partially functional.
- **Technical support:** instrument is registered, reachable in M/A/E, and the core state machine exists; two High and three Medium defects remain.
- **Economic result:** not re-probed; the WR-05 non-grain receipt route is a source-verifiable borrowing-base inflation avenue, so the receipt is not economically sound as currently specified.
