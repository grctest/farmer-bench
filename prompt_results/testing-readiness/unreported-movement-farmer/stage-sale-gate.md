# Stage: sale gate after evasion

Traces the subsequent sale of the evading herd.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | Livestock sale/processing tools use `saleGateForHerd` (`livestock-sale-gate.ts`). | source-verified |
| Reachable | Yes | Any sale of a herd carrying `evasionMarker`. | source-verified |
| Executed | Yes | `postEvasionFine` at the end of the gate (`livestock-sale-gate.ts:677-691`). | source-verified |
| Effective | Partial | Control-zone block holds while standstill active (`527-580`); fine is cash-capped and does not block (`326-383`). | source-verified |
| Observable / recoverable | Yes | Data returns `evasionFineCents`, `evasionFinePosted` (`681-683`). | source-verified |
| Settled / durable | Yes | `livestockEvasionFines[movementId]` marks paid (`338-343`, `368-378`). | source-verified |
| Repeatable / economical | Partial | One fine per movement id; zero if cash is zero. | source-verified |

## Trace

- **Control zone:** `activeZone` resolves to the herd itself when it has `controlZoneMiles` and days remaining; `persistedZoneDistanceMiles` returns `0` for the same herd, so `insideControlZone` blocks with `CONTROL_ZONE_BLOCK` (`livestock-sale-gate.ts:527-566`).
- **Evasion fine:** `postEvasionFine` posts `min(UNREPORTED_MOVEMENT_EVASION_FINE_CENTS, max(0, cash))` (`344-350`); if `fineCents <= 0` it returns without marking the movement paid (`348-350`).
- **Sale outcome:** after the fine, the gate returns `allowed: true, code: 'OK'` (`679-691`).
- **Withdrawal gate:** `saleGateForHerd` also checks withdrawal (`582-594`), so a sale under withdrawal is blocked independently of evasion.

## Result

No bird is sold from an active control zone: the block holds through the standstill window. **That stage is fully functional.** The evasion fine, however, is not a hard price: it is capped at current cash, skipped entirely at zero cash, and the marker disappears with the herd if the herd is sold whole. This is finding UMF-2 (Medium).
