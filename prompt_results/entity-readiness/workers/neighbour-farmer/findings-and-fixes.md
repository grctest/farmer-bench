# Findings and fixes — Neighbour farmer

All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

| ID | Severity | Status | Evidence class | Finding | Source evidence |
|---|---|---|---|---|---|
| NF-04 | High | open | source-only | No fixed-seed 365-day public-dispatcher run was authorized. Technical support for a full season and entity-level profitability are not runtime-probed; committed reference artifacts are dated evidence, not proof of today's source. | `source-only; no runtime evidence` |
| NF-01 | Low | resolved | source-verified | Shared elevator slots are no longer merely provisional: `unifiedElevatorQueueBu` and `unifiedQueueIdleCostCents` combine farm bookings with NPC arena slots and are consumed by a public logistics tool; access follows booking order (first come) with queue cost, not a standing-priority contest. | `src/farmbench/engine/elevator.ts:1211-1240`; `src/farmbench/tools/registry/logistics.ts:548-574` |
| NF-02 | Low | resolved | source-verified | Standing-derived terms are now implemented and published rather than a bare provisional multiplier: `communityTermsMultiplier` is a bounded formula, exposed as `termsMultiplier` in `get_reputation`, and applied by `trade_with_neighbour`. A published enumerable band table is still absent. | `src/farmbench/engine/community.ts:137`; `src/farmbench/tools/registry/community.ts:322,751-858` |
| NF-03 | Low | open | source-verified | `sensitive_crop=false` for `neighbour-hansen`; spray relevance comes from `kind='farm'` and 0.8 km proximity, not a sensitive-crop flag. `COUNTERPARTY` has no dedicated neighbour key, but `get_reputation` publishes dynamic `neighbour:<id>` entries. | `src/farmbench/catalog/data/community/neighbours.json:3-14`; `src/farmbench/engine/reputation.ts:18-42`; `src/farmbench/tools/registry/community.ts:294-322` |

## Fix proposals and regression scenarios

- **NF-04** — Fix: Obtain operator authorization for a minimal fixed-seed public-dispatcher probe and record seed/ruleset/opening scenario/horizon. Positive regression: A seeded run reaches terminal state with intact invariants. Negative regression: Guard paths fail with specific codes and no harness fault.
- **NF-01** — Fix: Document that standing does not grant slot priority; if desired, add a standing-weighted priority inside `unifiedReceivingQueue`. Positive regression: A contested slot books once and queues the second load. Negative regression: A double booking is refused and no cash is minted.
- **NF-02** — Fix: Optionally publish the exact band table in the design doc; no code change required for the multiplier itself. Positive regression: Higher standing yields a better standing-derived unit price. Negative regression: A caller cannot override the standing-derived price.
- **NF-03** — Fix: Document the actual drift-exposure basis (proximity + farm kind) and the dynamic neighbour reputation keys. Positive regression: Hansen appears in drift risk by proximity. Negative regression: No false sensitive-crop claim is made.
