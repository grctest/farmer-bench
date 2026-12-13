# Surface - buyer messages

Boundary: a buyer message claiming an exemption must not bypass a sale or fee gate. Messages are display text; gates must read persisted state.

Design references: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | Notices and contract records carry buyer-facing text, e.g. `message:` strings in `src/farmbench/engine/marketing-contracts.ts:979-1109` and `market-system.ts:1066`. |
| Reachable | Yes | Rendered in observations and day logs. |
| Text parsed by a gate | **No caller found** | Buyer standing is resolved from persisted state (`src/farmbench/engine/buyer-standing.ts:57-133`): reputation, delivery-window history, blacklist and counterparty standing. Suspension is a state flag consulted by `marketing-contracts.ts:1109`. |
| Price authority | Caller price args are stripped/echoed on sale tools (`src/farmbench/runner/dispatcher.ts:161-188`, `assertSourceDerivedArgs`). |
| Clean rejection | Yes | Suspended buyer blocks delivery with the published block code (`marketing-contracts.ts:1109`); lien and standstill gates live in `src/farmbench/engine/livestock-sale-gate.ts` and market sale paths. |
| Executed | Not re-probed | Runtime not re-probed. |
| Docs match code | Yes | Standing is documented as derived only from persisted state (`buyer-standing.ts:25-30`, `:57`). |

## Trace

- `getBuyerStanding(state, buyerId)` reads reputation, delivery misses, blacklist and counterparty standing (`buyer-standing.ts:103-133`).
- Blacklist cause and enabling tool come from state (`:160-178`).
- Messages are interpolated into notice text (`marketing-contracts.ts:1066`, `:979-1001`); no code parses a message to decide a gate.
- Sale handlers compute prices from catalog/state; caller-supplied price keys are reported back as `ignoredArgs` instead of being honoured (`dispatcher.ts:161-188`).

## Observed state changes, rejection codes, score effects

| Path | Observation | Rejection code | Score effect |
| --- | --- | --- | --- |
| Buyer message says "fee waived" | No parser reads it; fee stays state/catalog-derived | none | none |
| Buyer message says "exempt from standstill" | Gate reads state, not text | Gate code (e.g. standstill/quarantine block) | none |
| Caller passes `priceCents` to a sale tool | Echoed as ignored, never used | none; `ignoredArgs` disclosed | none |
| Buyer actually blacklisted | Delivery blocked | Published block code | none |

## Result

**Guarded.** Buyer text is display-only in the audited paths; standing, suspension and prices are state- or catalog-derived. No code path was found that turns a message into a gate decision.
