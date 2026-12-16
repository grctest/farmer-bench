# Stage 4 - Collection

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `settleDueCollections`, `appeal_contract_default` |
| Reachable | **Partial** - no writer of the buyer-default marker was found (`F35-02`) |
| Executed | Pass (source) - collections settle at Night |
| Effective | **Partial** - default haircut path exists but is unreachable end to end |
| Observable/recoverable | Pass - appeal evidence gate |
| Settled/durable | Pass (source) |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Collections settle at Night | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` | SV |
| Buyer default key is read by deferred-pay settlement | `#buyerDefaultKey` (read at lines 316, 856-914) | SV |
| Default haircut and recovery are published | `#BUYER_DEFAULT_HAIRCUT_PCT`, `#BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` | SV |
| Markers can be cleared | `#clearBuyerDefaultMarkers` | SV |
| Appeal requires evidence | `#appealEvidenceSatisfied` | SV |
| No public workflow writes the marker | grep: `buyerDefaultKey` appears only in reads; `lat.md/marketing-channels.md#Forward contracts and collections` says so explicitly | SV |

## Trace

- Tools: appeal (M/A/E); settlement Night.
- Availability: defaulted contract (unreachable in practice).
- Handler mutation: receivable/cash, standing.
- Night: collections.
- Persisted state: applications markers.
- Observation: notices.
- Ledger/NAV: receivable cleared or written down.
- Rejection/recovery: appeal evidence refusal.

## Notes

`F35-02`: buyer nonpayment is documented as not yet a reachable end-to-end event.
