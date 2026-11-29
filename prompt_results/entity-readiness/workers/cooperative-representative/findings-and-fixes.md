# Findings and fixes — Cooperative representative

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

| ID | Severity | Status | Class | Finding | Source evidence |
|---|---|---|---|---|---|
| CR-01 | Medium | open | source-verified | Premium is gated by the trusted buyer band (≥85) rather than the published neighbour band; a high-standing member below 85 gets no premium. | `tools/registry/community.ts:534-542`; `reputation.ts:96-103`; `markets.json:46` |
| CR-02 | Medium | open | source-verified | Community authority defaults to `ORG_OWNER_ID` when `actingAs` is omitted; `canSupervise` only runs for a non-owner id. | `tools/registry/community.ts:184-191` |
| NB-01 | Medium | open | source-verified | `trade_with_neighbour` accepts non-commercial neighbour kinds, so the co-op can be used as an arbitrary cash counterparty. | `tools/registry/community.ts:726-756` |
| NB-03 | Low | open | source-verified | NAV prices neighbour standing but donated points are undisclosed; `get_community` says relationships do not affect NAV. | `scoring.ts:400-422`; `tools/registry/community.ts:362` |
| CR-NORUN | High | open | source-only | No authorized fixed-seed 365-day run; relationship profitability not runtime-probed. | source-only; no runtime evidence |

## Fix proposals and regression scenarios

- **CR-01** (Medium, open) — **Fix:** Resolve the premium from one authority and publish the threshold in observations/rejection data. **Positive regression:** Score 90 conforming lot reports `premiumPct=2` and cash 2% above quote. **Negative regression:** Score 84 yields `premiumPct=0` with the threshold explained; caller premium ignored.
- **CR-02** (Medium, open) — **Fix:** Have the dispatcher supply the authenticated operator id and reject omissions with `NO_AUTHORITY`. **Positive regression:** Explicit owner `actingAs` settles one delivery. **Negative regression:** Omitted `actingAs` returns `NO_AUTHORITY` with no state change.
- **NB-01** (Medium, open) — **Fix:** Add `TRADE_COUNTERPARTY_KINDS` allow-list and reject other kinds before pricing. **Positive regression:** A sale to `neighbour-hansen` succeeds. **Negative regression:** A trade with `neighbour-coop` or a town returns `INVALID_COUNTERPARTY`.
- **NB-03** (Low, open) — **Fix:** Publish `pricedStanding`/`donatedPoints` and correct the NAV description. **Positive regression:** A sales-raised neighbour shows higher NAV. **Negative regression:** A donation-only neighbour shows flat NAV with donated points disclosed.
- **CR-NORUN** (High, open) — **Fix:** Obtain operator authorization and record probe configuration. **Positive regression:** A seeded run reaches terminal state with intact invariants. **Negative regression:** Guard paths fail with specific codes and no harness fault.

## Now-fixed / resolved items (no longer reproduce)

- Prior 'no co-op equity in NAV' claim — resolved: `scoring.ts:176` includes `coopEquityValueCents`. _[source-verified]_
- Prior 'no capital-call consequence' claim — resolved: `coop-system.ts:198-243` posts default debt and equity write-down. _[source-verified]_
- Prior 'co-op and competitor conflated' claim — resolved: `COOP_NEIGHBOUR_ID` vs separate competitor catalog. _[source-verified]_
