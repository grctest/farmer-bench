# Land-and-capital expansion farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is broad: credit/land/lease/water/infrastructure/machinery tools all reach real handlers, engine-derived pricing and Night settlement are wired, and NAV buckets cover the expanded assets. However no runtime dispatch or fixed-seed 365-day run was executed, so success cannot be claimed; economic payback is not verifiable from source alone.

## Scope

Evaluate credit and collateral, acquire land at auction or by lease, buy water rights, install drainage/infrastructure, buy/lease machinery and automation, farm added acres, and settle rent, loans, tax, and notices before deadlines. Livestock depth, processing, and certification are out of scope except where they affect land use or cash.

## Method and evidence

- Source-only audit of the current tree, grounded by non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and the full prompt; registry → validation → dispatch → handler → engine → Night → observation → ledger/NAV → invariants.
- No `bun test`, full check chain, CLI commands, scripts, runtime probes, or live providers were run.
- Evidence labels: **source-verified** and **committed-artifact** only; no **runtime-probed** claim.
- Parallel A1–A16 remediation may have changed source after this snapshot.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 0 |

No grounded defect was found in the current source for this persona; the partial verdict reflects source-only verification limits, not a found defect.

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully supported by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Capital | Fully supported by source | [stage-2-capital.md](stage-2-capital.md) |
| 3 | Land acquisition | Fully supported by source | [stage-3-land-acquisition.md](stage-3-land-acquisition.md) |
| 4 | Leasing | Fully supported by source | [stage-4-leasing.md](stage-4-leasing.md) |
| 5 | Water and infrastructure | Fully supported by source | [stage-5-water-and-infrastructure.md](stage-5-water-and-infrastructure.md) |
| 6 | Machinery | Fully supported by source | [stage-6-machinery.md](stage-6-machinery.md) |
| 7 | Settlement and profit | Not verifiable | [stage-7-settlement-and-profit.md](stage-7-settlement-and-profit.md) |

## Top open issues

1. No runtime proof: dispatcher reachability, a fixed-seed 365-day expansion, and terminal invariants were not probed.
2. Persona profitability (loan service, tax, upkeep, insurance, MMP fees against added-acre revenue) is unmeasured.
3. Former land-enterprise NAV double count is absent in current `src/farmbench/engine/scoring.ts#assembleNav`; re-check after concurrent remediation.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
