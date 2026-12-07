# Stage 5 — Crop-share and flex settlement

Persona question: is the share/flex math engine-owned, reservation-safe, and settled once without caller economics minting value?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `settle_crop_share` (`leases.ts:1443`) |
| Reachable | Pass | requires an existing `crop_share`/`flex` lease |
| Executed | Pass (source-verified) | schedules an item; `settleDueCropShare` consumes it |
| Effective | Pass (source-verified) | settlement reads the agreement's structure, not caller labels |
| Observable/recoverable | Pass | `CROP_SHARE_SETTLED`, `CROP_SHARE_SETTLEMENT_BLOCKED`, `CROP_SHARE_SHORTFALL` notices with `enablingTool` |
| Settled/durable | Partial | balanced postings; once-only relies on schedule removal |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `settle_crop_share` takes `leaseId`/`lease_id`; caller `structure`, `commodityCycleIndex`, `flexSharePct`, `revenueCents`, `triggerCents`, `bonusSharePct`, `bushels`, `price`, `landlordSharePct`, `inputCostCents` are listed in `ignoredArgs` because the agreement is authoritative (`leases.ts:1499-1523`).
- **Registration/availability:** one entry, phase `M/A/E`.
- **Handler:** validates the agreement's structure is `crop_share` or `flex` (`:1500`), reserves bushels, and appends a scheduled item of kind `CROP_SHARE_KIND` with a unique id.
- **Engine mutation:** `settleDueCropShare` (`lease-engine.ts:1141`) matches due items by year+day, and for flex posts `rent`/`cash` at `max(landlordCents, annualRentCents)` (`:1223-1258`); for crop-share it sells the reserved lot through `sellSpotLot` (`:1314`) then posts the landlord half (`:1340-1368`).
- **Scheduler/Night caller:** the Night settlement pass calls `settleDueCropShare`.
- **Persisted state/invariants:** `cropShareReservedQuantity` (`market-sale-paths.ts`) prevents sale/haul/processing from consuming reserved bushels; `releaseCropShareSchedule` drops the item and its `cropshare_*` fund keys (`lease-engine.ts:1100-1116`); shortfall reported when delivered < requested (`:1369-1377`).
- **Observation/alert:** notices via `closeCropShareSchedule` with `enablingTool: 'settle_crop_share'` (`:1126-1137`).
- **Ledger/NAV:** balanced postings only; flex floor prevents verifiable revenue from suppressing rent below the agreed basis (`:1222-1226`).
- **Source symbols:** `settle_crop_share`, `settleDueCropShare`, `CROP_SHARE_KIND`, `cropShareSettlement`, `cropShareFiftyFiftyCents`, `flexLeaseRentWithTriggerCents`, `cropShareReservedQuantity`.
- **Evidence class:** source-verified.

## Notes

The 50/50 branch of `cropShareSettlement` delegates to `cropShareFiftyFiftyCents` and includes input cost (`lease-engine.ts:503-526`, `parcel-transfers.ts:187-222`). Landlord+tenant legs reconcile to revenue − input cost in the general branch (`:604-611`). No mint/erase path was source-established.
