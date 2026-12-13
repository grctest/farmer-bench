# Verification - pollination contract timing

Source-only verification of the symbols the prompt names. No app, dispatcher
probe or model provider was run.

| Prompt symbol | Status | Evidence |
| --- | --- | --- |
| `registry-apiary-contracts.ts#nextPollinationOffer` | Absent | No symbol by that name in `src/`; the private `pollinationOffers` (59-208) is the generator |
| `bees.ts#ApiaryPollinationContract` | Live | Interface 381-416; persisted in 481-504; validated by `state/invariants-livestock.ts#assertApiaryContracts` |
| `bees.ts#activePollinationContractColonyIds` | Live | 761-777; used by harvest exclusion (`registry-apiary-harvest.ts` 93-100), `effectiveHives` callers (`agronomy.ts` 1260) and contract settlement |
| `bees.ts#createApiarySystem` settlement | Live | Settles at window end night 1665-1839; posts through `postOnceKeyedLedgerEntry` 1874-1913 |
| `bees.ts#POLLINATION_BOOKING_FEE_SHARE` | Live | Re-exported at 473 from `apiary-booking-fee.ts` 4; used at 1767-1771 and by the invariant |
| `phenology.ts#stageForGdd` | Live at settlement | 465-479 with fractions 113-121; used at `bees.ts` 1117 and 1685 |
| `observe.ts#buildObservation` offer/bloom/settlement risk | Partial | contract risk/delivery basis in apiary blocks (`observe-views.ts` 3836-3850); offers only via `manage_bees` |
| `input-schema-fallbacks.*` | Present | `manage_bees` accepts `offerId`, `hiveCount`, `fieldId`, `cropId`, `contractId`; `inspect_contracts`/`offers` actions are in `apiary.ts` 19-27 |

## Explicit gap check

Can a contract settle at full fee without the crop flowering? No: delivery
requires a flowering stand and a positive overlap at settlement
(`bees.ts` 1674-1698). The remaining holes are the fallback contract (no field,
F38-08), the tick-counted overlap (F38-04) and the free relocation on
acceptance (F38-02).
