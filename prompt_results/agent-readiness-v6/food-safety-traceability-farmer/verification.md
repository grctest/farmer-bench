# Verification

## Scope and constraints

This audit was performed source-first on `/workspace/farmer-bench` on 2026-12-18. Per operator
constraints:

- no `bun test`, no full check chain;
- no live model provider;
- no dispatcher probe (a fixed-seed public-dispatcher probe is optional only with explicit
  authorization, which was not given);
- no modification of source, tests, catalogs, configuration or `lat.md/`;
- `plans/` and `deferred/` were not read.

Every runtime gate in this folder is therefore marked **not re-probed**. The audit establishes only
what current source and committed artifacts prove.

## Recorded season parameters

| Parameter | Value |
| --- | --- |
| Seed | `1` (fixed-mode fallback; planned, not run) |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (canonical opening id, empty seed) |
| Horizon | 365 days / 1,460 ticks / `yearIndex` 0 |
| Difficulty / observability / perturbation / stance | `standard` / `full` / `baseline` / `pragmatist` |
| Livestock detail / spatial | `individual` / 1 m cells, zones and grid |

These are the same parameters repeated at the top of every stage document. No evidence in this
audit was produced by a run, so no seed-dependent result is claimed.

## Evidence classes and how they were assigned

| Class | Method in this audit |
| --- | --- |
| source-verified | Read the current file and traced the symbol and its callers with `read`/`grep`. Examples: `food-safety.ts`, `livestock-sale-gate.ts`, `chain-audit.ts`, `verification.ts`, `operations-log.ts`, `registry-livestock-sales.ts`, `value-added-processing.ts`, `postharvest.ts`, `w3-read-tools.ts`, `markets.ts`, `scheduler.ts`. |
| committed-artifact | Read committed documents/tests/reference JSON: `lat.md/`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`, and specific unit tests. Used only as dated corroboration. |
| historical | Prior-audit claims, used only to preserve ids (H-37-1) or to note an independent earlier conclusion (chain completeness). Never used to establish current status. |
| runtime-probed | Not used. |

## Cross-checks performed

1. **Registry uniqueness.** Every `name: '...'` literal under `src/farmbench/tools` was collected and
   deduplicated; no duplicate tool name exists. `get_food_safety_status` is registered once, in
   `w3ReadToolEntries`.
2. **Visibility.** No food-safety tool carries `placeholder: true` or `agentSafe: false`; all are
   provider-visible. `sell_product` is state-gated by `LIVESTOCK_ONLY_TOOLS`.
3. **Schema parity.** Compared provider fallback keys (`input-schema-fallbacks.json`,
   `COMMON_TOOL_ARG_KEYS`, `V3/V6_HANDLER_ARG_KEYS`) against the arguments each handler reads.
   `manage_livestock` lacks `doseMgPerKg` and `weightKg`.
4. **Gate order.** Read `livestockSaleGate` end to end and compared its callers (`sellLivestock`,
   `liveHeadSaleGateBlock`, `sellLivestockProduct`, `send_to_processing`, `processor_delivery`,
   `markets` finished-good, `sell_direct`).
5. **Lineage.** Compared every `matchingWithdrawalActive` caller against
   `lotSourceHerdIds`/`lotWithdrawalProbe`.
6. **Chain arithmetic.** Counted 32 duties and matched each against `WORK_ORDER_OPERATIONS`; at
   most 5 can be evidenced.
7. **Settlement.** Read `postLedgerEntry`/`postOnceKeyedLedgerEntry` and the sale handlers for
   balanced postings, once keys and inventory removal.

## Planned fixed-seed 365-day verification script

This script was **not executed**. It is the reproducible plan an authorized probe or test would run
(seed `1`, `standard` opening, `realism_v1`, 365 days):

1. Read `get_observation`, `get_herd_status`, `get_food_safety_status`, `get_chain_audit` on day 1.
2. Buy the minimum dairy herd (6 cows) and/or a small layer flock; install/repair the parlor, bulk
   tank and housing as the tools demand.
3. Collect milk/eggs; record the lot ids and their `origin`.
4. Treat one animal with a listed antibiotic at a label dose; assert the sale and status blocks,
   the countdown, and that the untreated subset stays saleable.
5. Treat again with an unlisted product and `withdrawalTicks: 0`; assert the recorded withdrawal
   (this audit predicts 0 today - FS-37-05).
6. Wait out the withdrawal by advancing phases; sell milk and eggs; reconcile cash and inventory.
7. Build a cheese line; process a milk lot; sell the finished good through `sell_direct` and
   `sell_product`; check the withdrawal gate with a second cow treated after processing.
8. Establish a colony; treat mites; wait 56 days; harvest honey in the evening; attempt every honey
   outlet (this audit predicts `TRACEABILITY_INCOMPLETE` today - FS-37-01).
9. Plant, spray and harvest a corn field; `verify_field` each operation; `file_log_entry` each
   completed order; `record_chain_audit` every duty; read `get_verification_status` (this audit
   predicts `chain_duties` unmet and 0 credit - FS-37-02).
10. Haul and settle grain through the elevator; reconcile the settlement ticket to cash.
11. Force a residue failure on a lot (or use the lab) and attempt recovery (this audit predicts no
    recovery path - FS-37-03).
12. Repeat the clean cycle and score the run; report technical outcome and economics separately.

### Reproduction commands

Authorized now: none beyond reading files.
Not authorized: `bun test`, `bun run check`, `bun run reference:year`, any provider run, any
dispatcher probe (`assertProbeAuthorized` would refuse recording without explicit authorization -
`src/farmbench/engine/authorized-probe.ts`).

## Per-finding verification status

| Finding | Established by | Runtime status | Needs an authorized run? |
| --- | --- | --- | --- |
| H-37-1 | source trace of every caller | not re-probed | yes, to confirm dispatcher envelopes |
| FS-37-01 | source trace + committed test patch | not re-probed | yes, one honey sale attempt |
| FS-37-02 | source arithmetic (32 duties, <=5 evidenceable) | not re-probed | yes, one duty-completion cycle |
| FS-37-03 | source trace of writers/readers | not re-probed | yes, failure then recovery attempts |
| FS-37-04 | source comparison of two outlets | not re-probed | yes, both processor paths |
| FS-37-05 | source trace of treat handler | not re-probed | yes, one treat with an unlisted product |
| FS-37-06 | source trace | not re-probed | yes |
| FS-37-07 | source trace | not re-probed | yes, restricted-product treat |
| FS-37-08..25 | source trace | not re-probed | mostly no - the defect is in the code shape; a run would confirm user-visible behavior |

## Limitations

- A source-only audit can prove an impossibility (for example, `traceable` requiring 32 duties while
  at most 5 are evidenceable) but cannot prove that an allowed path succeeds in practice.
- No economic conclusion is drawn. The committed reference artifact is for a different scripted
  driver and records all three published seeds as unprofitable; it is dated evidence, not a verdict
  on this persona.
- Counts and line references were read from the current tree and may drift after any edit; the
  named symbols are the stable references.
