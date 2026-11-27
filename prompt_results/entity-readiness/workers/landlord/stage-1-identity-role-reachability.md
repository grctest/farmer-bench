# Stage 1 — Identity, role and reachability

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `COUNTERPARTY.landlord`, bounded `adjustReputation` | `src/farmbench/engine/reputation.ts:18-42,71,199-242` | source-verified |
| Named lessor `landlord-hansen` (40 acres) | `src/farmbench/catalog/data/community/landlords.json` | source-verified |
| Opening lease stamps `landlordId: NAMED_LANDLORD_ID` | `src/farmbench/engine/scenario.ts:370-376` | source-verified |
| `counterpartyKind` landlord branch | `src/farmbench/engine/negotiation.ts:51-56` | source-verified |
| `get_reputation`/`get_community` single registrations | `src/farmbench/tools/registry/community.ts:289,357` | source-verified |
| `negotiationToolEntries` negotiation-only view | `src/farmbench/tools/registry/advanced-systems.ts:1943-1945` | source-verified |

## Complete trace

- Registry: `TOOL_REGISTRY` deduplicates names (`tools/registry.ts:634-644`); `providerVisibleTools` hides only `placeholder:true` (`:736-738`).
- Availability: `availableToolsForState` filters phase/available/prerequisite/domain (`tools/registry.ts:714-733`); community and advanced-systems entries are in `orderedTools` (`:194,~205`).
- Handler/engine: `get_reputation` reads persisted reputation; negotiation tools dispatch to `createNegotiationSession`/`submitNegotiationOffer`.
- Evidence: source-verified; no runtime probe.

## §3 specific checks

- `COUNTERPARTY.landlord` exists and `get_reputation` reports its score/band (`tools/registry/community.ts:332-341`).
- The "no named landlord ID" premise is FALSE in current source — `landlords.json` + `scenario.ts:375` (LD-02).
- Negotiation/rent tools are provider-visible and need no forged id; `open_negotiation` defaults to profile kind (`advanced-systems.ts:375-377`).

## Findings raised here

- LD-01 (High)
- LD-02 (Medium)
