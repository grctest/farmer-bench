# Stages 1–2: Orientation and collection

## Stage 1 — Orientation

| Field | Value |
|---|---|
| Public surface | `get_market_standing`, `get_contract_terms`, observation blacklist alert |
| Registration | `tools/registry/market-channels.ts:388` |
| Handler data | defaults, blacklistedBuyers, counterpartyStanding, directSales (`market-channels.ts:394-405`) |
| Observation | blacklist alert `observe-alerts.ts:2858-2870`; standing views `observe-views.ts:1392`, `1409`, `1497-1498` |
| Evidence class | source-verified |

Exposed: buyer standing, blacklist and a default counter. The per-contract `buyer_default:` marker is exposed in the observation contracts slice (`observe-views.ts:1379-1415`, fields `defaultMarkers`/`blacklistedBuyers`/`appealEvidenceReady`), though not in `get_market_standing`. **Not** exposed: scheduled/due collections (no `collection` slice in observation or obligations). See F35-4 (corrected: Medium -> Low).

## Stage 2 — Collection

| Field | Value |
|---|---|
| Engine | `settleDueCollections` (`marketing-contracts.ts:316`) |
| Caller | `settleDueForwardContracts` (`1002`) |
| Trigger | evening phase, `kind === 'collection'`, amount > 0, due (`320-329`) |
| Posting | cash debit / marketing credit (`333-341`) |
| Evidence class | source-verified |

`settleDueCollections` posts the **scheduled** collection amount. It does not compute a haircut: the 50% haircut is applied earlier, when a deferred-pay receivable is settled (`839-869`). The prompt attributes the reduced receipt to `settleDueCollections`, but that function only receives what was already booked.

And nothing is ever booked: the collection item is created only when `recoverableCents > 0` (`909-929`), and `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` is 0 (`163`), so `recoverableCents` is always 0. The collection path is therefore dead (F35-3).
