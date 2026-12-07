# Land-and-capital expansion farmer — audit index

Narrow strategy: a scale-up farmer whose edge is acquiring and financing land, leases, water and machinery. The question is whether this capital/land tech tree works end-to-end through the public tool surface over a full 365-day season.

## Overall verdict: Partially functional

- Technical result: the capital, land, lease, water/infrastructure, machinery and settlement surfaces are broadly present and engine-owned prices are used. Two lease-registry defects remain: rent renegotiation is registered twice under different names (F11-01, Low) and `create_lease` labels a catalog-priced lease as `source: 'negotiated'` (F11-02, Low). Full runtime behavior across 365 days was not re-probed.
- Economic result: **not re-probed**. No dispatcher probe authorized; one-season payback of land/water/machinery capital is not measured.

## Fixed setup

- Seed: 42
- Ruleset: current single ruleset
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime: not re-probed.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-orientation.md](stage-orientation.md) | Fully functional |
| 2 Capital | [stage-capital.md](stage-capital.md) | Fully functional |
| 3 Land acquisition | [stage-land-acquisition.md](stage-land-acquisition.md) | Fully functional |
| 4 Leasing | [stage-leasing.md](stage-leasing.md) | Partially functional (F11-01, F11-02) |
| 5 Water and infrastructure | [stage-water-infrastructure.md](stage-water-infrastructure.md) | Fully functional |
| 6 Machinery | [stage-machinery.md](stage-machinery.md) | Fully functional |
| 7 Settlement and profit | [stage-settlement-profit.md](stage-settlement-profit.md) | Fully functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 2 Low (F11-01, F11-02).

## Verification

See [verification.md](verification.md).
