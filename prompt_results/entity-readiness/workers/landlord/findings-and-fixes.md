# Findings and fixes — Landlord

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

| ID | Severity | Status | Class | Finding | Source evidence |
|---|---|---|---|---|---|
| LD-01 | High | open | source-verified | `open_negotiation` reads generic `COUNTERPARTY.landlord` standing; leases/NAV use `landlordReputationKey` (named lessor). Good lease conduct does not shift a new negotiation. | `tools/registry/advanced-systems.ts:381-388`; `reputation.ts:167-180`; `scoring.ts:426` |
| LD-02 | Medium | resolved | source-verified | Prompt premise 'no named landlord ID' is stale: `landlord-hansen` is catalogued and bound to the opening lease. | `catalog/data/community/landlords.json:4-8`; `lease-shared.ts:11`; `scenario.ts:375` |
| LD-03 | Medium | open | source-verified | Clawback is cash-capped and coarsely triggered from any standing crop rather than the restriction code; a cash-poor breach posts no loss. | `lease-engine.ts:1311-1315,1340-1353`; `finance/transfers-night.ts:310-323` |
| LD-04 | Medium | open | source-verified | Expiry is observable but a lapsed negotiation session has no reopen path; recovery requires a fresh id. | `advanced-systems.ts:137-162`; `financial-lifecycle.ts:211`; `negotiation.ts:380-385` |
| LD-05 | Low | open | source-verified | `reputation.ts:7` and `tools/registry/community.ts:362` still say standing does not affect NAV, but `scoring.ts:400-428` prices landlord and neighbour standing. | `reputation.ts:7`; `tools/registry/community.ts:362`; `scoring.ts:400-428` |

## Fix proposals and regression scenarios

- **LD-01** (High, open) — **Fix:** Derive `relationshipScore` from `landlordReputationKey(state, subjectId)` and publish the resolved key. **Positive regression:** After `landlord-hansen` reaches 60, `open_negotiation` reports 60 and a shifted counter-quote. **Negative regression:** With no lease history the generic key resolves to 50, explicitly named.
- **LD-02** (Medium, resolved) — **Fix:** Update audit prompts/docs; keep the named id in the landlord path. **Positive regression:** A direct read shows one catalogued lessor bound to the opening lease. **Negative regression:** Removing the catalog row makes `landlordReputationKey` fall back to generic — detect it.
- **LD-03** (Medium, open) — **Fix:** Post the full clawback to payables when cash is short and trigger from the persisted restriction code. **Positive regression:** A CRP breach posts a balanced fine/payable and one notice. **Negative regression:** With zero cash an obligation stays visible; a conforming cover posts nothing.
- **LD-04** (Medium, open) — **Fix:** Add a public `reopen_negotiation` tool or allow `open_negotiation` with an expired id. **Positive regression:** After expiry, reopening yields an open session at persisted standing. **Negative regression:** An offer against the expired session returns `EXPIRED` and mutates nothing.
- **LD-05** (Low, open) — **Fix:** Update both descriptions to state that standing changes prices/terms and selected NAV buckets. **Positive regression:** Direct reads show consistent wording. **Negative regression:** Documentation-only; canonical hashes unchanged.

## Now-fixed / resolved items (no longer reproduce)

- LD-02 ('no named landlord ID') — RESOLVED: `landlord-hansen` is catalogued (`landlords.json`) and stamped as `lease.landlordId` (`scenario.ts:375`). The prompt premise is stale. _[source-verified]_
- Prior 'landlord not in NAV' claim — resolved: `scoring.ts:426-428` prices `landlordReputationKey` standing. _[source-verified]_
- Prior 'no negotiation tools' claim — resolved: `open_negotiation`/`get_negotiation_status`/`negotiate_lease`/`decide_rent_renegotiation` are exposed. _[source-verified]_
