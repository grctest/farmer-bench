# Findings and fixes — honey farmer (v6)

Source-only audit; findings re-derived from current `src/`. No runtime result is claimed. Regression scenarios are proposed, not executed. A concurrent A1–A16 remediation stream was active; mapped actions are pending unless visible in the current tree.

## Severity-ranked table

| ID | Sev | Stage | Grounded finding (source-verified) | Exact current source | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | A-map |
|---|---|---|---|---|---|---|---|---|
| HNY-01 | Critical | 1/2 | `establish` derives a colony id from `state.apiary.length + 1`; after any colony is removed, a new colony reuses an existing id and the next persisted read throws duplicate colony ids. | `src/farmbench/tools/livestock/registry-livestock-bees.ts:115`; `src/farmbench/engine/state/invariants-foundation.ts:456` | Derive ids from a canonical monotonic sequence (as other entities do) or track a high-water mark; add a post-loss establish regression. | Lose B-006, establish again: new id B-007, next tick valid. | Establish after full liquidation: ids remain unique. | A13 |
| HNY-02 | Critical | 3 | `plan_move` writes a hive-move notice id from colony/year/day only; two same-day moves for one colony collide and the next tick throws duplicate notice ids. | `src/farmbench/tools/livestock/registry-apiary-upkeep.ts:262`; `src/farmbench/core/ids.ts#uniqueNoticeId` | Wrap the id in `uniqueNoticeId(...)` or add the move count/sequence. | Two moves same day: two distinct notice ids, next tick valid. | One move: stable code and enabling hint preserved. | A11 |
| HNY-03 | High | 6 | `sell_product` enforces `apiarySaleBlocked`, but `trade_with_neighbour action:sell` consumes any matching lot by product id and posts cash with no withdrawal/food-safety gate. | `src/farmbench/tools/livestock/registry-livestock-sales.ts:575`; `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` (280); `src/farmbench/tools/registry/community.ts:229-265` | Route all product-selling outlets through the shared food-safety gate (or restrict `trade_with_neighbour` to non-controlled products). | Honey in withdrawal: both outlets reject with `HONEY_WITHDRAWAL_ACTIVE`. | Clean honey: both outlets sell once. | A3 |
| HNY-04 | High | 6 | No apiary-pure profitable reference exists; committed whole-farm artifacts report a seed-1 loss and id/safety defects distort any apiary margin. | `README.md`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Add a sanctioned apiary-only driver/reference band with feed/treatment/extraction costs disclosed; keep flags tied to recomputed profit. | Apiary-only driver reaches terminal state with a disclosed margin. | Duplicate-id crash or withdrawal sale escapes fail the reference check. | — |

## Concurrent plan caveat

A-map IDs are optional; re-check live source before closing any finding.
