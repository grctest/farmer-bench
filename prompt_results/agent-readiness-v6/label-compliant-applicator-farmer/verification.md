# Verification

## Basis

- **Seed / ruleset / opening / horizon:** standard ruleset, default opening, 365-day horizon; no fixed-seed dispatcher probe was authorized.
- **Docs:** all non-test `lat.md` (structural pass), targeted compliance-trade, precision-agronomy, crops, community-welfare, environmental-systems, scheduler, machinery-labor, finance, scoring, tool-catalog and tool-plumbing sections; root `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` not read.
- **Source:** `engine/application-constraints.ts` label/checker/REI/resistance sections; `tools/work-order-label-checks.ts` (full); `tools/work-order-planning.ts#sprayLegalContextWithBuffer`; `tools/registry-work-orders.ts#createSprayWorkOrder`; `tools/registry-work-order-activation.ts` activation gate; `tools/registry/field-work.ts` spray/scout entries; `tools/registry/w3-read-tools.ts` label tool; crop harvest PHI seams; drift/resistance callers.
- **Catalog:** crop-protection product ids checked against label keys.
- **Not run:** `bun test`, full check chain, live provider, dispatcher probe, `lat check`.

## Evidence classes

| Claim | Class |
|---|---|
| Tool schemas, phases, aliases | source-verified |
| Label table contents and unit mapping | source-verified |
| Blocking sets and policy default | source-verified |
| Creation vs activation legal inputs | source-verified |
| Consequence callers | source-verified |
| Prior L-01/L-02 status | historical, re-checked |
| Yield/profit outcomes | not verifiable without an authorized run |

## Limits

Source-only: gates and defects can be established, runtime success cannot. No seed establishes persona profitability.
