# Findings and fixes

Ranked. Runtime was not re-probed.

## F11-01 — Low — Rent renegotiation is registered twice under two names

- Severity: Low (localized registry/document drift; duplicate agent-facing surface).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/community.ts:1626` (`negotiate_lease`) and `src/farmbench/tools/registry/land-auctions.ts:602` (`request_rent_renegotiation`); alias table `src/farmbench/tools/registry.ts:324`.
- Why: Two registry entries expose the same rent-renegotiation mechanic. Both create a pending request with a decision deadline and the same enabling tool `decide_rent_renegotiation` (`community.ts:1671-1702`, `land-auctions.ts:664-698`), but use different id prefixes (`RENEG-COMMUNITY-...` vs `RENEG-...`), so an agent can create two parallel pending requests for one lease and the ids/records can diverge.
- Exact fix: Keep one canonical entry (`request_rent_renegotiation`) and make `negotiate_lease` an alias that normalizes to the same action, or remove `negotiate_lease` from the registry and its fallback schema (`input-schema-fallbacks.ts:230`). Ensure one id generator and one deadline function (`rentRenegotiationDeadline`).
- Positive regression: exactly one pending renegotiation can exist per lease; a second request is rejected as already pending.
- Negative regression: the removed/aliased name either resolves to the canonical action or returns a clear unknown-tool error; existing saved runs with `RENEG-COMMUNITY-*` ids still load.

## F11-02 — Low — `create_lease` labels catalog-priced rent as `source: 'negotiated'`

- Severity: Low (misleading persisted label).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/leases.ts:439-447`.
- Why: `create_lease` derives rent from `catalogLeaseRentPerAcreCents` (`leases.ts:395-398`) and never consumes a negotiation session, yet passes `source: 'negotiated'` to `createLeaseAgreement`. The genuinely negotiated path is `settle_negotiated_lease` (`leases.ts:500-648`). Reports and invariants that branch on `source` can misclassify a posted-rate lease as negotiated.
- Exact fix: Pass `source: 'catalog'` (or the actual structure source) in `create_lease`; reserve `'negotiated'` for `settle_negotiated_lease`.
- Positive regression: a lease created via `create_lease` has `source !== 'negotiated'`; one via `settle_negotiated_lease` has `source === 'negotiated'`.
- Negative regression: both still produce a valid lease with a unique id and a plantable field.
