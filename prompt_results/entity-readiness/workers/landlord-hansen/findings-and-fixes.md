# Findings and fixes — Landlord Hansen (named lessor) (renewed analysis, 2026-11-30 current-source trace)

Scope: only Landlord Hansen (named lessor). Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 2 prior finding(s) resolved since the prior audit; 3 finding(s) remain open.

## Open findings

### LH-01 — High — High — (High) — Named-lessor standing drives leases/NAV but not the negotiation opening

`landlord-hansen` is a real catalogued lessor (`catalog/data/community/landlords.json:4-8`, `NAMED_LANDLORD_ID` at `engine/lease-shared.ts:11`) stamped into the opening lease (`engine/scenario.ts#buildStartingState`). `reputation.ts#landlordReputationKey` resolves it for lease renewal (`engine/lease-engine.ts:1230`, `:1499`), rent renegotiation (`tools/registry/community.ts:1468`), land auctions (`tools/registry/land-auctions.ts:630`) and NAV (`engine/scoring.ts:426`), and `negotiation.ts#counterpartyKind` classifies it as `landlord`. But `open_negotiation` reads the generic `COUNTERPARTY.landlord` score (`tools/registry/advanced-systems.ts:383-388`), so standing earned by the named lessor does not price the negotiation.

- **Fix:** in `src/farmbench/tools/registry/advanced-systems.ts` near `:386`, resolve the relationship score via `landlordReputationKey(state, subjectId)` instead of `COUNTERPARTY.landlord`, and publish the resolved key in `data`.
- **Positive regression:** after named-lessor standing rises to 60, a new negotiation reports `relationshipScore=60` and shifted terms.
- **Negative regression:** with no lease history the named key resolves to neutral 50, reported explicitly, never silently switching to the generic key mid-session.

### LH-02 — Medium — Medium — (Medium) — Named lease clawback is cash-capped and coarsely triggered

Conservation breaches on the named lease post through `engine/lease-engine.ts#applyLeaseClawback:1297-1359` but are capped by current cash (`:1315-1319`, zero cash → no-op) and triggered by any standing crop on the enrolled parcel (`engine/finance/transfers-night.ts:317-323`), not by the persisted restriction code plus a specific crop. The named lessor id appears only in the notice text (`:1348-1355`), not as a separate reputation consequence.

- **Fix:** in `src/farmbench/engine/lease-engine.ts#applyLeaseClawback` post the full clawback to `accounts_payable` when cash is short, and in `src/farmbench/engine/finance/transfers-night.ts:317-323` trigger from `conservationRestriction.code` plus the current field crop.
- **Positive regression:** a breach posts a full balanced clawback and a `LEASE_CLARITY_BREACH` notice tied to the named lease id.
- **Negative regression:** a zero-cash breach leaves a payable obligation (not a silent no-op); a conforming cover crop posts no clawback.

### NB-03 — Low — Low — (Low) — NAV prices neighbour standing but donated points undisclosed

`engine/scoring.ts:399-422` prices neighbour standing net of `foodBank.donationStandingPoints`; `get_community` (`tools/registry/community.ts:362`) reports standing without the split and says relationships do not affect NAV.

- **Fix:** publish `pricedStanding`/`donatedPoints` per neighbour in `src/farmbench/engine/community.ts#communityReport` and `buildObservation`; correct NAV description.
- **Positive regression:** sales-raised standing shows a higher NAV standing line.
- **Negative regression:** donation-only gain shows the same band with a flat NAV line and disclosed donated points.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| NB-01 | generic trade accepts non-commercial neighbour kinds | `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`community.ts:93-96`) enforced at `tools/registry/community.ts:803-810`, returning `INVALID_COUNTERPARTY` with `validKinds` | source-verified |
| NB-02 | drift exposure was unconditional | drift exposure is now kind/bounded by `neighbourWithinDriftDistance` and `DRIFT_KIND_MAX_DISTANCE_KM` (`community.ts:576-611`), with `driftExposureForPlacement` (`apiary-quality.ts:740`) and `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` (`certifications.ts:303`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| LH-01 | High | OPEN — High — (High) — Named-lessor standing drives leases/NAV but not the negotiation opening |
| LH-02 | Medium | OPEN — Medium — (Medium) — Named lease clawback is cash-capped and coarsely triggered |
| NB-03 | Low | OPEN — Low — (Low) — NAV prices neighbour standing but donated points undisclosed |
| NB-01 | — | RESOLVED in current source (see above) |
| NB-02 | — | RESOLVED in current source (see above) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

