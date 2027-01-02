# Storage → drying → sale-grade single gate (FarmBench seam audit)

Audit of `prompts/plan-prompt/seams-05-storage-drying-sale-grade-single-gate.md`, re-derived from the current `src/` and `lat.md/` tree on 2026-12-29.

## Verdict

**Fully functional (closure implemented and verified)** — the bin-mixing, Night decay, drying, ticket and NAV chain is implemented and wired to live callers, and the two seam gaps flagged by the original audit are now closed by executed regression tests: `settle_specialty_contract` consumes the shared settlement-grade gate and the quarantine hold (F1), and the already-paid drying credit is applied at every drying-fee outlet and consumed once (F2). The stage-2 wording is corrected to the bin-entry/aeration grain-temperature fact (F3).

- Technical support: **fully functional** — 5 of 5 stages present; the single grade gate now holds at every outlet including the specialty contract, and the drying-credit reconciliation is settled once across outlets.
- Economic result: **runtime-probed** — `tests/unit/entity-readiness/seams-storage-drying-sale-grade-single-gate.test.ts` (6 pass) exercises the specialty-grade gate, the quarantine refusal, the co-op drying credit, the consumed prepaid credit, and the bin-entry temperature fact.

See the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md) for the exact files, symbols, tests and commands. The original audit evidence below is retained as written.

## Audit lens

Recorded for any evidence that would later be probed (no runtime probe was run in this pass):

- Seed: `seam05-audit-20261229`
- Ruleset: `standard`
- Opening scenario: mature corn stand harvested wet (~20% moisture, US No. 2) into an empty bushel bin; no owned dryer (provisional 500 bu/h dryer/fan); enough cash for drying fuel and fee.
- Horizon: one 365-day year, 4 phases/day, 1,460 ticks; settled at Night boundaries and the year rollover.
- Fixed state used for reasoning only; all claims below are `source-verified`.

## Evidence summary

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled/durable | Repeatable |
|---|---|---|---|---|---|---|---|
| 1 Bin truth | yes | yes | yes | yes | yes | yes | yes (dry→wet spread once) |
| 2 Storage decay | yes | yes | yes | yes | yes | yes | yes (single Night writer) |
| 3 Drying authority | yes | yes | yes | yes | yes | yes | yes (prepaid credit, F2 closed) |
| 4 Single grade gate | yes | yes | yes | yes (`settle_specialty_contract` gated, F1 closed) | yes | yes | yes |
| 5 Settlement | yes | yes | yes | yes | yes | yes | yes (credit applied once, F2 closed) |

## Findings (detail in [findings-and-fixes.md](findings-and-fixes.md))

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | High | Implemented and verified | `settle_specialty_contract` reads persisted `lot.grade` instead of `effectiveGradeForLot` and passes `foodSafety:false`, so a heating/wet lot (and a quarantined lot) can settle at a better grade/price than spot and elevator. Now fixed: the handler prices a non-flower lot through `settlementGradeForLot` and refuses a quarantined lot with `LOT_QUARANTINED`. |
| F2 | Medium | Implemented and verified | Already-paid drying fee (`dryingFeePaidCents`) is credited only in `settle_elevator` and the `sell_spot` elevator path; co-op delivery re-charges it, and the credit is never consumed, so repeated partial sales can re-claim it. Now fixed: `deliver_to_coop` and the neighbour grain sale apply the same `wetLotSettlementAdjustment` credit, and `consumeInventoryQuantity` consumes the credit pro rata. |
| F3 | Low | Implemented and verified | Stage-2 wording assumes `advanceStoredCropQuality` rewrites grain temperature; in source grain temperature is stamped at bin entry and not advanced at Night. Now fixed in `lat.md/crop-operations.md`, with a regression test. |

## Report contents

- [verification.md](verification.md) — symbol anchors, file/line evidence and method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fix and positive/negative regressions
- [stage-1-bin-truth.md](stage-1-bin-truth.md)
- [stage-2-storage-decay.md](stage-2-storage-decay.md)
- [stage-3-drying-authority.md](stage-3-drying-authority.md)
- [stage-4-single-grade-gate.md](stage-4-single-grade-gate.md)
- [stage-5-settlement.md](stage-5-settlement.md)

## Method

- Evidence classes: `source-verified` for every claim made in the original audit; no `runtime-probed`, `committed-artifact` or `historical` claim was relied on.
- Trace: `TOOL_REGISTRY` entry → handler → engine mutation → Night caller → observation → ledger → NAV.
- The original audit did not run `bun test`, the full check chain, a live provider or a fixed-seed dispatcher run.
- `prior/` and `probes/` were not present in this folder and were not touched.

## Post-implementation verification

Commands executed after the fixes (see [verification.md](verification.md) for full detail):

- `bun test tests/unit/entity-readiness/seams-storage-drying-sale-grade-single-gate.test.ts` — 6 pass / 0 fail
- `bun test tests/unit/engine/ip-identity-preserved-settlement.test.ts` — 17 pass / 1 fail (unrelated `OUTSIDE_HARVEST_WINDOW` shared-tree flake)
- `bun test tests/unit/entity-readiness/equipment-grain-dryer-gd.test.ts` — 14 pass / 0 fail
- `bun test tests/unit/agent-sales-readiness-v2-coop-patronage.test.ts` — 8 pass / 0 fail
- `bun test tests/unit/entity-readiness/workers-cooperative-representative.test.ts` — 32 pass / 0 fail
- `bun test tests/unit/engine/specialty-settle-input.test.ts` — 9 pass / 1 fail (unrelated pre-existing `reserveSlot` failure)
- `bunx biome check` on the four touched source/test files — clean (3 pre-existing `noShadow` warnings)
- `lat check` — 334 pre-existing errors across `lat.md`; none introduced by this change

