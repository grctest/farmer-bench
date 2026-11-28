# Stage 1 — Identity, role and reachability

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `COUNTERPARTY.landlord` reputation key exists | `src/farmbench/engine/reputation.ts:29` | source-verified |
| `get_reputation` exposes it | `src/farmbench/tools/registry/community.ts:289-353` | source-verified |
| Named lessor `landlord-hansen` exists (40 acres) | `src/farmbench/catalog/data/community/landlords.json:4-8` | source-verified |
| Catalog uniqueness/dedup validation | `src/farmbench/catalog/community.ts:39-71` | source-verified |
| Opening lease stamps `landlordId=landlord-hansen` | `src/farmbench/engine/scenario.ts:375` | source-verified |
| `counterpartyKind` classifies both keys as `landlord` | `src/farmbench/engine/negotiation.ts:51-56` | source-verified |
| Negotiation + rent tools registered/provider-visible | `src/farmbench/tools/registry.ts:194,199,578-644,736-738` | source-verified |

## Complete trace

- Registration: `negotiationToolEntries` from `advanced-systems.ts:1943` enters `TOOL_REGISTRY`; unique-name index at `registry.ts:635-644`; provider visibility at `:736-738`; availability at `:714-728`.
- Handler/open: `open_negotiation` (`advanced-systems.ts:302-439`) resolves profile and standing; `negotiate_lease` (`community.ts:1431-1512`) validates lease and authority.
- Engine mutation: `createNegotiationSession` (`negotiation.ts:280-336`) persists session; `landlordReputationKey` (`reputation.ts:167-180`) resolves named lessor for lease paths.
- Observation/NAV: `get_negotiation_status`, `get_reputation`, `get_community`; `scoreFarmRun` prices named-lessor standing (`scoring.ts:426`).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Named lessor exists in catalog — yes; the prompt's "no named landlord ID" is stale (LD-02).
- Negotiation opens against `neg-landlord-standard` profile — supported by catalog/profile lookup (`advanced-systems.ts:319-325`), but standing source is the generic key (LD-01).
- No caller-forged counterparty id needed for buyer path; landlord path keeps caller override except buyer profile (`:372-377`).

## Findings raised here

- LD-01 (High), LD-02 (Medium).
