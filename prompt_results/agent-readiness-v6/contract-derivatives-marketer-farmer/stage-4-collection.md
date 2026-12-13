# Stage 4 - Collection

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Night caller | `settleDueForwardContracts` (`src/farmbench/engine/marketing-contracts.ts:831-1030`) from the market system (`src/farmbench/engine/market-system.ts:551`) |
| Deferred-pay clearing | evening-phase due payments; receivable credited, cash debited, haircut on buyer default (`marketing-contracts.ts:838-905`) |
| Buyer default | `buyerDefaultKey` marker (`:151-160`), haircut `BUYER_DEFAULT_HAIRCUT_PCT`, standing -25, blacklist, notices, optional collection booking (`:905-990`) |
| Collection | `settleDueCollections` (`:323-390`), collection item `COLLECT-<contractId>` with unique id and due day/year (`:917-935`) |
| Appeal | `appeal_contract_default` (`src/farmbench/tools/registry/market-channels.ts:268`), evidence gate `appealEvidenceSatisfied` (`marketing-contracts.ts:174-...`), restoration `clearBuyerDefaultMarkers` (`:308-320`) |
| One-time | receivable set to 0 and status settled after payment (`:895-905`); collection `alreadyBooked` guard (`:920-922`) |
| Ledger/NAV | receivables account credited, cash debited; NAV includes receivables (`scoring.ts#navCore`, bucket `receivables`) |

## Traced behavior

- A deferred-pay contract's receivable is paid on its due evening. If the buyer
  defaulted, the receivable takes the published haircut, the remainder is
  written off or booked as a delayed collection at the recovery rate, and the
  buyer is blacklisted with an appeal path.
- `appeal_contract_default` requires evidence; success clears the default
  markers and restores standing (`market-channels.ts:295-380`).
- Collection IDs are `COLLECT-<contractId>`, unique per contract, and guarded
  against re-booking.
- The seller's delivery settlement (`settleCropShare`/contract delivery)
  clears delivered quantity exactly once by contract status.

## Stage verdict

**Fully functional (source-verified).** Receivable clearing, default
handling, appeal evidence and collection IDs are all real, unique and
state-derived.
