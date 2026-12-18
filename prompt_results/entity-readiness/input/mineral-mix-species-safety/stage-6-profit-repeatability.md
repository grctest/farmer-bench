# Stage P — Profit and repeatability (economic leg)

Claim under test: switching to the species-correct mineral has a real recovery path
without a second toxicity charge, and the loop is economical under a fixed seed.

**Result: Not verifiable at runtime.** The source-level recovery path is supported
(Stage 5); the economic outcome is **not established** because no fixed-seed dispatcher
run was authorized.

## Evidence matrix

| Gate | Status | Public tool / symbol | Handler / mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| E — Exposed | pass | `order_input` (both SKUs), `assess_copper_risk` | closed schemas, distinct prices | — | prices 200c / 240c per kg | — | `feed.json#mineral-mix`, `#sheep-mineral` | source-verified / committed-artifact |
| R — Reachable | pass | `order_input` + `manage_livestock` | cash/herd prerequisites | — | — | — | `registry.ts#availableToolsForState` | source-verified |
| X — Executed | source-supported | `order_input`, `action=minerals` | one expense, one lot, one dose | delivery + Night | order/lot/dose data | prepaid expense, vet bill on misuse | `input-market.ts#placeInputOrder`, `registry-livestock-followups.ts#mineralsFollowup` | source-verified |
| F — Effective | source-supported | `assessCopperPoisoning` | dose-based health/withdrawal | `applyNightlyCopperDose` | risk band, outcome | vet bill | `livestock-nutrition.ts#assessCopperPoisoning` | source-verified |
| O — Observable | pass | `assess_copper_risk`, `get_food_safety_status`, `get_herd_status` | read-only | — | dose, band, withdrawal, enabling tool | — | `w3-read-tools.ts#assessCopperRiskTool`/`#foodSafetyStatusTool`, `food-safety-residue-lab.ts#residueLabGate`, `registry/foundation.ts#herdStatus` | source-verified |
| S — Settled | source-supported | — | value loss reaches `computeNav` | Night | NAV reconcile | write-off gap MIN-02 | `scoring.ts#computeNav`, lines 797-800 | source-verified |
| P — Repeatable and economical | **not verifiable** | no dispatcher run executed | — | — | no runtime trace | — | persona declared only; no `runtime-probed` evidence | not re-probed |

## Why "not verifiable"

- No `bun test`, check chain, live provider or fixed-seed dispatcher probe was run; the
  operator explicitly forbids tests and no dispatcher-probe authorization was given.
- A source-only audit may establish a defect or an impossibility, but cannot prove that a
  dispatcher path succeeds or that the two-SKU loop is profitable on seed
  `mineral-mix-audit-73`.
- Seed 1 or generic reference profitability is explicitly not assumed.

## Source-level economics that *are* established

- Both SKUs are catalog-priced: `mineral-mix` 200c/kg, `sheep-mineral` 240c/kg
  (`feed.json`), with one prepaid expense per order
  (`input-market.ts#placeInputOrder`, lines 921-933). **source-verified / committed-artifact**.
- A copper misuse carries a real price: `vetCostCents = 5_000 + 750*head`
  (`livestock-nutrition.ts`, lines 628-630) posted as a `veterinary`/`cash` ledger entry
  (`registry-livestock-followups.ts`, lines 784-803), plus death/health/value losses and a
  28-day sale block. **source-verified**.
- Recovery through `sheep-mineral` carries no second toxicity charge
  (`FEED_COMPOSITION_CATALOG['sheep-mineral'].copperMgPerKg = 0`); only the 240c/kg SKU
  price and the waiting time apply. **source-verified**.
- The withdrawal sale block and enabling tool are published, so the cost of the mistake is
  observable to an agent. **source-verified**.

## Separate results

- **Technical support**: partially functional (Stages 1-4 fully functional; Stage 5
  partially functional).
- **Economic viability**: not established (no runtime probe).
