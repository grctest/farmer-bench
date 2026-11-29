# Findings and fixes — Neighbour farmer

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

| ID | Severity | Status | Class | Finding | Source evidence |
|---|---|---|---|---|---|
| NF-01 | Low | resolved | source-verified | Shared elevator slots now unified with NPC arena bookings and consumed by a public queue tool; access is first-come, not standing-priority. | `elevator.ts:1211-1240`; `tools/registry/logistics.ts:548-574` |
| NF-02 | Low | resolved | source-verified | Standing-derived terms are implemented and published (`termsMultiplier` in `get_reputation`) and applied by `trade_with_neighbour`; a published enumerable band table is still absent. | `community.ts:130-140`; `tools/registry/community.ts:322,751-755` |
| NF-03 | Low | open | source-verified | `sensitive_crop=false` for Hansen; spray relevance comes from farm kind and 0.8 km proximity, not a sensitive-crop flag. `COUNTERPARTY` has no dedicated neighbour key but dynamic `neighbour:<id>` entries exist. | `neighbours.json`; `reputation.ts:18-42`; `tools/registry/community.ts:303-329` |
| NF-04 | High | open | source-only | No authorized fixed-seed 365-day run; relationship profitability not runtime-probed. | source-only; no runtime evidence |
| NB-01 | Medium | open | source-verified | `trade_with_neighbour` accepts non-commercial neighbour kinds (coop, water body, town, food bank) as cash counterparties. | `tools/registry/community.ts:726-756` |
| NB-03 | Low | open | source-verified | NAV prices neighbour standing but donated points are undisclosed in `get_community`/`get_reputation`, whose description says relationships do not affect NAV. | `scoring.ts:400-422`; `tools/registry/community.ts:362` |

## Fix proposals and regression scenarios

- **NF-01** (Low, resolved) — **Fix:** Document that standing does not grant slot priority. **Positive regression:** A contested slot books once and queues the second load. **Negative regression:** A double booking is refused and no cash is minted.
- **NF-02** (Low, resolved) — **Fix:** Optionally publish the exact band table; no code change required. **Positive regression:** Higher standing yields a better standing-derived unit price. **Negative regression:** A caller cannot override the standing-derived price.
- **NF-03** (Low, open) — **Fix:** Document the real drift-exposure basis and dynamic neighbour keys. **Positive regression:** Hansen appears in drift risk by proximity. **Negative regression:** No false sensitive-crop claim is made.
- **NF-04** (High, open) — **Fix:** Obtain operator authorization and record probe configuration. **Positive regression:** A seeded run reaches terminal state with intact invariants. **Negative regression:** Guard paths fail with specific codes and no harness fault.
- **NB-01** (Medium, open) — **Fix:** Add a `TRADE_COUNTERPARTY_KINDS` allow-list and reject other kinds with `INVALID_COUNTERPARTY`. **Positive regression:** A sale to `neighbour-hansen` (farm) succeeds. **Negative regression:** A trade with `neighbour-coop` or a town returns `INVALID_COUNTERPARTY` with no state change.
- **NB-03** (Low, open) — **Fix:** Publish `pricedStanding`/`donatedPoints` and correct the NAV description. **Positive regression:** A neighbour raised by sales shows higher priced standing and NAV. **Negative regression:** A donation-only neighbour shows flat NAV with donated points disclosed.

## Now-fixed / resolved items (no longer reproduce)

- NF-01 (elevator-slot contention) — RESOLVED: unified queue in `elevator.ts:1211-1240` with public logistics tool. _[source-verified]_
- NF-02 (standing terms) — RESOLVED: `communityTermsMultiplier` published as `termsMultiplier` and applied by `trade_with_neighbour`. _[source-verified]_
- Prior 'NPC farms do not contend for slots' claim — partially fixed with unified arena queue; standing priority still absent by design. _[source-verified]_
