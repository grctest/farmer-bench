# Gate 10 - Repeatable and economical

Prompt `05-broilers` | Run identity as `README.md`. Evidence: **source-verified**; no runtime probe.

| Trace field | Record |
|---|---|
| Public tool/action and schema | A second batch through `buy_livestock` or the hatchery, then the same grow/process/sell/dispose calls |
| Registration/availability predicate | Same as the first batch; a broiler herd row is reused by `buy_livestock` when one exists |
| Handler | Same handlers as gates 1-9 |
| Engine mutation | `compactPoultryBatches` archives terminal batches so the 12-batch incubator does not permanently lock; `allocateHerdId` keeps ids monotonic |
| Scheduler/Night caller | Same Night passes |
| Persisted state | New batch ids; old herd fields persist (disease stamps, treatments, movement history, disposal keys) |
| Observation/alert | Same readouts |
| Recovery action | Same |
| Buyer/disposal gate | Same |
| Ledger/NAV settlement | Same; no double posting by once keys |
| Exact source symbol | `src/farmbench/engine/poultry.ts#compactPoultryBatches`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#allocateHerdId`; `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` |
| Evidence class | source-verified; runtime repeatability **not verified** |

Source assessment:

- A second batch can reach a terminal state: the batch moves `rearing -> finish` at `BROILER_GROWOUT_DAYS` (63) in `advanceLayerProgramNight`, `compactPoultryBatches` drops finish rows on the next set, and the herd head is sold/processed/culled through a gated outlet.
- Guard paths fail safely on the source: unknown herd/batch/lot ids return `NOT_FOUND`/`UNKNOWN_ID` without mutation; double bookings are refused; duplicate claims are refused by phase/day stamps; a missing head count refuses depopulation.
- Support cost is separate from viability: the audit's verdict is about whether the chain works, not whether a broiler enterprise is profitable.

Source-verified economics (committed-artifact catalog prices): broiler purchase 400 c/head; starter/grower/finisher feed 55/50/45 c/kg at ~6.93 kg over 63 days (~330-380 c/bird); `meat-chicken` 130 c/lb. At market weight (3.5 kg = 7.72 lb) the processor pays `7.72 * 0.72 * 130 = ~723 c` at grade A before welfare/standing/transport, while `process_livestock` mints `7.72 * 130 = ~1,003 c` of inventory value before grade. A full 2,500-bird batch therefore grosses roughly 1.8M c via the processor versus 2.5M c via process-then-sell at grade A; feed and purchase cost roughly 1.9M c. The margin is thin and basis-dependent, which is exactly why the outlet discrepancy in BR-10 matters.

Not verifiable here: harness faults, actual seeded mortality, and cash outcomes for a second batch. No runtime probe is authorized.

Result: **NOT VERIFIED at runtime; source-level PASS with caveats** (BR-02, BR-03, BR-10).
