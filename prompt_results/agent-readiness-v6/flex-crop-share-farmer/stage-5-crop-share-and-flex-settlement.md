# Stage 5 — Crop-share and flex settlement (flex crop-share farmer)

## Stage verdict

**Not functional.** The handler schedules caller-declared bushels, price, share, input cost and flex trigger values; the Night sweep posts a crop sale and cash for revenue that was never delivered from inventory.

## Scope

`settle_crop_share` with `leaseId` and structure-derived inputs; crop-share bushels/price/share/input-cost math, flex revenue/trigger/bonus math, scheduled `crop_share_settlement` items, Night split postings, and caller mint/erase of value.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `settle_crop_share` M/A/E in `src/farmbench/tools/registry/leases.ts#leasesToolEntries:684` with a hand-written `inputSchema` listing `bushels`, `priceCentsPerUnit`, `landlordSharePct`, `inputCostCents`, `revenueCents`, `triggerCents`, `bonusSharePct`, `flexSharePct`, `commodityCycleIndex` | source-verified |
| Provider schema / aliases | `leaseId`/`lease_id`, `bushels`/`quantity`, `priceCentsPerUnit`/`price` admitted | source-verified |
| Dispatcher validation | Schema validates types/required alternative only; no economic bound against state | source-verified |
| Handler | `leases.ts:724-905` derives `structure` from the agreement, computes `revenueCents = round(bushels × priceCentsPerUnit)` and stores share/input/trigger values in `programsState.funds` plus a `crop_share_settlement` scheduled item | source-verified |
| Engine mutation | `src/farmbench/engine/lease-engine.ts#settleDueCropShare:905-1051` reads the scheduled amount and funds and posts ledger effects | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` via finance-system | source-verified |
| Persisted state / invariants | `state.scheduled` item id `CS-${year}-${day}-${n+1}`; `programsState.funds['cropshare_...']`; `assertStateInvariants` | source-verified |
| Observation | `CROP_SHARE_SETTLED` notice; no pre-scheduled value preview beyond tool result data | source-verified |
| Ledger / NAV / scoring | Crop-share branch posts `cash` debit + `crop_sales` credit for the full caller revenue, then `rent` debit + `cash` credit for landlord share; flex branch posts `rent`/`cash` for caller-derived landlord amount | source-verified |

## Positive path

For a genuine `crop_share` lease, the agent supplies delivered bushels and a market price; the Night postings record the crop sale, pay the landlord's share as rent and clear the scheduled item and funds once. For a `flex` lease, base rent is scaled by a commodity cycle or revenue trigger and posted once as rent.

## Negative / guard path

Fixed leases are rejected (`VALIDATION_ERROR`). But nothing checks that `bushels` corresponds to an inventory lot or that `priceCentsPerUnit` comes from the catalog/market: an agent can schedule an arbitrarily large phantom sale and receive the tenant share in cash, or set `revenueCents`/`triggerCents`/`bonusSharePct` to inflate/deflate flex rent.

## Citations

`src/farmbench/tools/registry/leases.ts#settle_crop_share`, `src/farmbench/engine/lease-engine.ts#leaseStructureSettlement`, `src/farmbench/engine/lease-engine.ts#settleDueCropShare`, `src/farmbench/engine/lease-engine.ts#CROP_SHARE_KIND`, `src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents`, `src/farmbench/engine/parcel-transfers.ts#cropShareFiftyFiftyCents`, `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- F3-80-1 — Critical — caller-supplied bushels/price produce phantom `crop_sales` cash at settlement; derive quantity from a real inventory lot and price from `src/farmbench/engine/market-system.ts` or catalog before scheduling.
- F3-80-3 — High — flex trigger/revenue/bonus/share values are caller-declared; derive them from state (market revenue, catalog trigger) and ignore conflicting caller inputs.
