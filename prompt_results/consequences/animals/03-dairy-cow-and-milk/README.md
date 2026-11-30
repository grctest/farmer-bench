# Consequence audit — dairy cow and milk (`03-dairy-cow-and-milk`)

## Overall verdict

**Partially functional.** The audited `src/` implements a dense dairy chain: `dailyMilkKg`/`missedMilkingFactor` remove 15% per missed session with a three-session cap, `mastitisSccUplift` and `deriveMilkComponents` drive `milkGrade`/`milkSccDiscountFactor`, `dairyTankTick` and `nextTankTempC` model passive heat leak with graded `tankDumpShare` and `milkSpoilageShare`, `tankDumpNotice` and nightly `dumpedMilkLossCents` post a real loss, `milkAndBlock` gates withdrawal/SCC/temperature at collect, `milkHoldStatus` blocks held lots, and `sellLivestockProduct` freezes grade/components/SCC on the lot at collection so later herd movement cannot reprice it. It lacks a dairy-fire/milk-spill consequence, `bulkTankObservation` is an uncalled helper, the sale-path temperature block is neutralized by a clamp, and per-cow SCC detail is opt-in. All verdicts are source-derived; no runtime was probed.

## Technical-support result

Technical support is **partially functional**: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` reaches `buy_livestock`, `manage_livestock action=collect/milk_screen`, `manage_dairy`, herd-health tools and `sell_product`, and the Night tick persists lactation, SCC, mastitis, tank temperature and dump state. The gaps above are source-verified, not harness crashes.

## Economic result

Economic viability is **not verifiable from a source-only audit**. Source arithmetic proves a warm or high-SCC lot is discounted/dumped/refused and that dumping posts a ledger loss, but it cannot prove seed-level profit, a second lactation's terminal state, or realized cooler-service economics.

## Run identity

- Seeds: `1`, `2`, `3` recorded as identity only; not replayed.
- Ruleset: `standard`; `realism_v1` relevant only to `advanceDisposalCompounding` and zoned seams.
- Opening scenario/detail: full observability, `herd` livestock detail, baseline perturbation, standard difficulty, pragmatist stance. Opening `LIVESTOCK` has only `H-001` layer, so a `dairy_cow` herd must be bought via `buy_livestock`; `facility_dairy_freestall_medium`/`_large` are the freestall anchors and `water_system`/parlor/bulk tank the coupling structures.
- Horizon: 365 days; 730 days for SCC/dry-off/hold carry-over.
- Runtime: **not re-probed** — no dispatcher probe, tests, lint, typecheck, `lat check`, full check chain or providers.

## Evidence classes

- **source-verified** — claim traced to an actual exported symbol and live caller in current `src/`.
- **committed-artifact** — catalog values and published constants read from shipped files without execution.
- **historical** — prior report text; none used as current proof.
- **runtime-probed** — none. A projected yield or advisory notice is never counted as a milk lot settlement.

## Gate verdicts

| Gate | Verdict | Document |
|---|---|---|
| 1 Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2 Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3 Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4 Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5 Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6 Observable and actionable | Partially functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7 Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8 Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Supporting documents

- [Causal-chain matrix](causal-chain-matrix.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
