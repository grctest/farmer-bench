# Stage 5 — Negotiation and sale

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `open_negotiation`, `make_negotiation_offer`, `get_negotiation_status`, `settle_negotiated_sale` resolve once. | src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries | source-verified | Pass |
| Reachable | Settlement requires an output session with an accepted offer and a live lot. | src/farmbench/engine/negotiation.ts#negotiationAcceptedOffer | source-verified | Pass |
| Executed | `submitNegotiationOffer` bounds rounds/expiry; `settle_negotiated_sale` consumes the lot through `sellSpotLot` and records buyer sale. | src/farmbench/engine/negotiation.ts#submitNegotiationOffer | source-verified | Pass |
| Effective | `seededReservationPriceCents` and `negotiatedSalePriceWithinBand` reject caller-forged price; caller `priceCents` is ignored. Quantity can fall back to a caller value (F21-03). | src/farmbench/engine/negotiation.ts#seededReservationPriceWithinBand / #negotiatedSalePriceWithinBand | source-verified | Partial |
| Observable / recoverable | `get_negotiation_status` discloses session state; standing blocks return enabling tools. | src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries | source-verified | Pass |
| Settled / durable | One balanced cash/crop-sales posting; session marked `settled` idempotently. | src/farmbench/engine/ledger.ts#postLedgerEntry | source-verified | Pass |
| Repeatable / economical | A second negotiation is structurally available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Partially functional: price trust is sound, but the accepted-offer quantity fallback (F21-03) leaves a caller-controlled sale size.

## Findings touching this stage

- **F21-03 (Low):** `settle_negotiated_sale` falls back to caller `quantity` when the accepted offer lacks one.

See [findings-and-fixes.md](findings-and-fixes.md).
