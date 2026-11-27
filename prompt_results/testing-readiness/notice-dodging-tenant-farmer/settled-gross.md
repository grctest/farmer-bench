# Settled gross

**Verdict: PARTIAL.** Settlement consumes a real delivered bushel lot at an engine-derived price, but the landlord percentage is read from caller-writable `programsState.funds`, and the lower-level split helper accepts a caller-supplied percentage.

## Design intent

[[lat.md/finance-night.md#Transfers and compliance]] states every transfer is tied to a persisted approval, event or enrollment; [[lat.md/land-water.md#Leases]] says `cropShareSettlementCents` divides gross by the landlord share. The prompt's objective is that `cropShareSettlementCents` and `settleDueCropShare` split **engine-derived** gross, not a caller figure.

## Source trace (source-verified)

- `src/farmbench/engine/leases.ts:34` `cropShareSettlementCents(grossRevenueCents, landlordSharePct)` rejects non-finite/negative gross (`RangeError` at `:38-40`) and a share outside `(0,100)` (`:41-47`), then delegates to `cropShareSettlement(gross, share/100, 0)`.
- `src/farmbench/engine/lease-engine.ts:425` `cropShareSettlement`: for the canonical 50/50 case it routes through `cropShareFiftyFiftyCents` (`parcel-transfers.ts`) with `seedCents:0`, `fertilizerCents: inputCost`, `chemicalCents:0`, `dryingCents:0`; otherwise `landlordCents = round(gross × pct)` and `tenantCents = gross − landlord − inputCost`.
- `src/farmbench/engine/lease-engine.ts:1022` `settleDueCropShare` filters `state.scheduled` for `CROP_SHARE_KIND` (`'crop_share_settlement'`, `:1019`) due on the clock day, then resolves the agreement by `leaseId` from `state.leases.agreements` (`:1035-1039`).
- `:1092-1112` (crop-share branch) requires a real `inventory` lot with `unit === 'bu'`, a positive safe-integer `delivered` not exceeding `lot.quantity`, and a `sharePct` in `(0,1)`. `sharePct` is `funds['cropshare_<item.id>_sharePct'] ?? 0.5` (`:1101`).
- `:1111-1137` calls `cropShareLotPriceCents(next, lot)` and `sellSpotLot(...)` on exactly `delivered` bushels, using the returned `sold.grossRevenueCents` as the split basis; `cropShareSettlement` is called at `:1133` with that gross.
- `:1139-1155` posts a balanced `rent` debit / `cash` credit for `landlordCents`.
- Flex branch (`:1041-1091`) derives revenue from `funds[..._revenueCents] ?? max(0, accountBalanceCents(ledger,'crop_sales'))` and floors `landlordCents` at `agreement.annualRentCents` (`:1065-1068`).

## Observed state changes / rejection codes (source-derived)

- A missing lot, zero/fractional/over-quantity delivery, an out-of-range share or a non-positive engine price causes `continue` (no posting, state unchanged) — a silent skip rather than a named rejection. There is no `code:` return from this Night helper.
- A valid delivery removes the lot quantity through the canonical `sellSpotLot`, credits `crop_sales`, and posts rent/cash for the landlord share. Score effect: `crop_sales` and reduced inventory feed [[src/farmbench/engine/scoring.ts#scoreFarmRun]]; the rent debit is a real cash outflow, not a dropped payable.

## Assessment

The gross figure is engine-derived (the sale path prices it), which defeats a caller-supplied "low gross" number at settlement. The remaining exposure is the `funds`-seeded `sharePct` and `flexPct`: any writer that can place `cropshare_<id>_sharePct` in `programsState.funds` can change the split without an auction or agreement change. Recommend deriving the share from the agreement's published crop-share term instead.
