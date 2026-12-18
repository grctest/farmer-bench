# 50 - The machine-age-condition farmer (re-run)

Audit of one narrow sales/valuation lens on FarmBench: engine hours as an age proxy, a stable full-condition value basis, and whether repair spend compounds NAV through a full 365-day, four-phase season. Scope is the age/condition-to-value transmission path only; auctions are in scope only where they settle that value.

## Verdict

**Conditionally ready - the valuation loop is live and settles, but the same machine has several incompatible engine marks and repair is NAV-negative at dealer prices for a typical machine.**

What is proven live:
- `machineAgeYears` is not display-only: it feeds `realisticResaleValueCents`, which writes the persisted resale that `collectRawSums` sums into the machinery NAV bucket.
- `fullConditionValueCents` is a stable stamped basis; wear and repair preserve it and rescale resale from it.
- `AUCTION_AGE_DEPRECIATION_PER_YEAR` really reduces the settled auction hammer.
- `collectRawSums` uses condition-scaled `resaleValueCents`, **not** purchase cost, so the suspected dead seam is refuted.
- `sell_machine` uses the engine quote and a caller-supplied `salePriceCents` is echoed back in `ignoredArgs` (probed), enforced centrally by `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs`.

What blocks making it agent-ready:
- The auction outlet prices a machine at roughly 2-2.6x its NAV carrying mark (probed: one auction raised NAV by 552,744c on seed 1).
- Repair at the dealer raises the machinery bucket by only 103,846c while charging 360,000c (probed).
- Observation hides failed auction listings, and there is no withdraw path.
- The committed machinery reference artifact predates the current valuation code and no longer reproduces.

## Evidence legend

- **source-verified** - file/symbol plus live-caller chain read in this checkout.
- **runtime-probed** - fixed-seed (`--seed 1`) dispatcher call executed for this audit; no files written, no test suite run.
- **committed-artifact** - a checked-in JSON artifact, labelled with its age.
- **historical** - an artifact that predates the code it is supposed to describe.

No test suite was run (operator compute constraint). No live model provider was called.

## Fixed-seed probes run for this audit

| Id | Probe | Result |
|---|---|---|
| P1 | `runSalesMechanicScenario('machinery_resale_auction','1')` (dispatcher path) | opening NAV 22,465,978c -> terminal 23,018,722c, profit **+552,744c**, cash flow +891,352c, ledger balanced |
| P2 | seed 1, `utility_tractor_75` (65 cond, 3200 h): `repair_machine` dealer +20 then `sell_machine` with `salePriceCents` | repair charged 360,000c, machinery NAV +103,846c (net **-256,154c**); sale proceeds 413,106c, `salePriceCents` echoed in `ignoredArgs` |

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | partial - condition yes, hours/full-condition no |
| 2 Age proxy | [stage-2-age-proxy.md](stage-2-age-proxy.md) | works - hours proxy feeds NAV, with a second calendar basis |
| 3 Depreciation | [stage-3-depreciation.md](stage-3-depreciation.md) | works at auction; not the constant on the direct-sale outlet |
| 4 Condition baseline | [stage-4-condition-baseline.md](stage-4-condition-baseline.md) | works - basis is stable; legacy fallback caveat |
| 5 Repair effect | [stage-5-repair-effect.md](stage-5-repair-effect.md) | works mechanically, NAV-negative at dealer prices |
| 6 NAV aggregation | [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md) | works - machinery bucket is condition-scaled resale |
| 7 Sale settlement | [stage-7-sale-settlement.md](stage-7-sale-settlement.md) | engine quote authoritative; marks disagree across surfaces |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | cash lands; committed evidence is stale; no repair-year artifact |

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md)
