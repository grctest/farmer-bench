# Land-and-capital expansion farmer — agent readiness v6

## Overall verdict: Fully functional (source-verified, runtime not re-probed)

Technical support is fully wired in current source: credit underwriting ignores caller ratings and disburses on a fixed Night order; land auction, purchase and sale post engine-derived prices and materialize plantable fields; fixed/flex/crop-share/grazing leases bind to state and settle at Night; water, drainage, infrastructure, machinery, automation and power all have live Night/tick callers; NAV and invariants include land, water, machinery, structures and automation. One low-severity alias drift remains (two public names for rent renegotiation). Economic viability is not verifiable from source alone; no fixed-seed season was run.

## Scope

Acquire and finance land, leases, water and machinery; farm the added acres; settle rent, loans, tax and notices before deadlines over one 365-day horizon. Livestock depth, processing, certification and apiary are out of scope except where they affect land use or cash.

## Method and evidence

- Source-only audit of current `src/farmbench`, non-test `lat.md/` docs, root `README.md` and `CHANGELOG.md`; traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/NAV → invariants.
- No seed/ruleset/opening/horizon committed; no `bun test`, check chain, CLI, dispatcher probe or live model. Runtime behaviour is **not re-probed**.
- Evidence labels: **source-verified**, **committed-artifact** (design docs), **historical** (prior audits, not authority). No runtime-probed claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully supported by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Capital | Fully supported by source | [stage-2-capital.md](stage-2-capital.md) |
| 3 | Land acquisition | Fully supported by source | [stage-3-land-acquisition.md](stage-3-land-acquisition.md) |
| 4 | Leasing | Partially functional (alias drift) | [stage-4-leasing.md](stage-4-leasing.md) |
| 5 | Water and infrastructure | Fully supported by source | [stage-5-water-and-infrastructure.md](stage-5-water-and-infrastructure.md) |
| 6 | Machinery | Fully supported by source | [stage-6-machinery.md](stage-6-machinery.md) |
| 7 | Settlement and profit | Not verifiable | [stage-7-settlement-and-profit.md](stage-7-settlement-and-profit.md) |

## Top open issues

1. **F11-01 (Low)** — two public tools, `negotiate_lease` (`tools/registry/community.ts:1429`) and `request_rent_renegotiation` (`tools/registry/land-auctions.ts:587`), expose the same rent-renegotiation seam and both append to `state.landAuctions.renegotiations` with different id prefixes; no duplicate-decision guard distinguishes them for the agent.
2. No Critical/High/Medium defect was re-derived from current source. Prior v3 caller-fee mint, birth-year crash, auction-fee and land-enterprise double-count findings are absent in current source (see verification.md).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
