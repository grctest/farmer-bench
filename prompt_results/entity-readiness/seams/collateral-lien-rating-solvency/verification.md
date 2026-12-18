# Verification record: collateral → lien → rating → solvency

## What was checked and how

- **Method:** source-first static audit. Read the design docs first (`lat.md/*.md` excluding `tests/**` and `.cache/**`, with `tool-catalog.md`/`tool-plumbing.md`/`tools.md` as the implementation map, plus root `README.md` and `CHANGELOG.md`), then traced `TOOL_REGISTRY` → handler → engine mutation → Night settlement → observation → ledger/scoring → invariants.
- **Evidence frame (recorded, not executed):** seed `1`, `standard` ruleset, default opening scenario, 365-day horizon. No fixed-seed dispatcher probe was authorized or run; **runtime behavior was not re-probed**. No `bun test`, no check chain, no live model provider.
- **Labels:** **source-verified** for all current statements. Prior report content in this folder is **historical** only and was used solely as a lead. No **runtime-probed** or **committed-artifact** claim. Committed artifacts are dated evidence and were not treated as proof of today's behavior.

## Source files inspected (with the symbols that decided each finding)

- `src/farmbench/engine/lender.ts`
  - `hasWarehouseReceipt` (`:169`), `resolveCollateralValueCents` (`:706`), `deriveCollateralFunds` (`:773`), `recordCollateralPledge` (`:637`), `recordLienRelease` (`:794`), `hasLienRelease` (`:819`), `lienSaleGuard` (`:844`), `lienSaleDecision` (`:856`), `lienSaleStatusForLot` (`:893`), `fishLienSaleGuard` (`:924`), `pledgedSaleAllowed` (`:945`), `LENDER_BAND_TERMS` (`:366`), `operatingLineLimit` (`:384`), `lenderStandingBand` (`:1305`), `lenderReadoutExtras` (`:1418`).
  - Constants: `COLLATERAL_PLEDGE_PREFIX = 'collateral_pledge:'` (`:570`), `LIEN_RELEASE_PREFIX = 'lien_release:'` (`:576`), `LIEN_PAYOFF_PREFIX = 'lender_payoff:'` (`:579`).
- `src/farmbench/engine/credit.ts`
  - `creditRatingFromApplications` (`:583`), `applyRatingEvent` (`:604`), `applyCreditRatingEvent` (`:637`), `recordLoanDefaultConsequences` (`:667`), `applyOverdraftDistress` (`:706`), `creditProductAvailable` (`:779`), `lenderStandingTermFactor` (`:902`), `pledgedCollateralValueCents` (`:962`), `pledgedCollateralHeadroomCents` (`:992`), `CREDIT_LIEN_RELEASE_PREFIX = 'lien_release:'` (`:577`), `COLLATERAL_ADVANCE_PCT = 60` (`:958`), `OVERDRAFT_DISTRESS_FEE_CENTS = 10000` (`:568`), `OVERDRAFT_DISTRESS_DAYS = 3` (`:571`).
- `src/farmbench/engine/finance.ts` — `borrowOperatingLine` (`:274-312`), `lenderStandingTermFactor` use (`:458`), default consequence caller (`:683`).
- `src/farmbench/engine/finance/lending-night.ts` — `applyOverdraftDistress` (`:167`), `borrowOperatingLine` rollover (`:96`), `lenderStandingTermFactor` (`:77`).
- `src/farmbench/engine/community.ts` — `donationOutletDecision` (`:278`), `neighbourSaleBlock` (`:372`) — no lien check.
- `src/farmbench/engine/markets.ts` — `sellSpotLot` (`:932`) — no lien check.
- `src/farmbench/engine/scoring.ts` — `computeNav` (`:1032`), `isBankrupt` (`:1041`), `forcedLiquidationNav` (`:1242`), `terminalSettlementPayout` (`:1702`), `bankruptcyReason` (`:1788`), `forcedWindowDeadline` (`:1831`).
- `src/farmbench/engine/transaction-friction.ts` — `LIEN_LOCK_MODE = memo_only` (`:359-374`).
- `src/farmbench/tools/registry/finance.ts` — `borrow_operating_line` (`:367-484`), `get_credit_status` (`:1262`), `get_lender_status` (`:1500`), `get_insolvency_status` (`:1778`).
- `src/farmbench/tools/registry/finance-credit.ts` — `request_credit` (`:174`), rating denial (`:316-318`), `pledge_collateral` (`:781-892`), `release_lien` (`:898`), `pay_off_lien` (`:998`), `file_lender_package` band use (`:690-702`).
- `src/farmbench/tools/registry/community.ts` — `deliver_to_coop` (`:511`), `trade_with_neighbour` (`:881`), `donate` (`:1386`).
- `src/farmbench/tools/registry/market-channels.ts` — `lienSaleStatusForLot` call sites (`:715`, `:766`, `:818`, `:1010`).
- Additional outlet call-sites checked: `structures.ts:230`, `machinery.ts:1489`, `machinery-auction.ts:192/456`, `manure.ts:90`, `diversification.ts:88`, `leases.ts:1059`, `markets-specialty.ts:947`, `logistics.ts:1484`, `perennial-blocks.ts:1182/1353`, `animal-enterprises.ts:1559`, `crop-animal-expansion.ts:672`, `market-system.ts:1561`, `engine/marketing-contracts.ts:1187`.
- `src/farmbench/tools/registry.ts` — registry assembly (`financeToolEntries` `:168`, `communityToolEntries` `:202`), `providerVisibleTools` (`:968`), `availableToolsForState` (`:1054`); `finance.ts:323-324` wraps `financeCreditToolEntries`, so the pledge/credit tools are provider-visible.

## Re-verification of the three carried caveats

| Caveat | Current source result |
|---|---|
| F1 — `deliver_to_coop` / `donate` dispose of pledged lots without the lien guard | **Still open**, and broadened: `trade_with_neighbour action:sell` is a third bypass. All three consume inventory without `lienSaleGuard`; see Stage 2. |
| F2 — operating-line draws ignore the credit rating | **Still open**: `borrowOperatingLine` (`:282-289`) never reads the rating; the handler's `D` check (`:443`) gates only optional `consent:true`. |
| F3 — `lenderStandingBand` gives C/D the same terms as A/B | **Still open**: `D → STABLE` (`:1315-1316`) and `STABLE === STRONG` in `LENDER_BAND_TERMS` (`:372-373`); the band is a live limit authority through `operatingLineLimit` → `file_lender_package`. |

## Resolved items re-checked (not re-reported)

Pledge value asset-derived / caller values ignored; `lienSaleGuard` shared by the listed grain, equipment, contract, perennial, machinery, fish and disposal outlets; `lenderStandingTermFactor` and `hasWarehouseReceipt` live; distress fee balanced and once per year; rating events live from persisted defaults. Details in the README "Resolved since prior audit" section.

## Limits

- No 365-day run, dispatcher probe, or test command was executed, so repeatability and economics are not runtime-proven; all findings are source-derived (a defect or impossibility can be established; dispatcher success cannot).
- The outlet bypasses were established by reading the handlers and their gate helpers, not by dispatching a delivery/donation/trade.
- Line numbers are from the source at audit time and may drift with later edits; symbols are the stable references.
