# Agent readiness — the seed-supply and refuge farmer (v6 re-audit)

**Audit scope.** One narrow strategy: a seed buyer whose edge is supply — order the right seed with deposits, pass refuge checks, hold buffer stock within caps, and reroute around supplier shocks and strikes, never breaching trait stewardship. The question is whether this input-procurement tech tree works end-to-end through the public tool surface over a full 365-day season. Variety agronomics, grain trading, livestock, farmer home life and succession are out of scope.

**Run context for every claim in this folder.** Source-only re-audit of current `src/farmbench` and `lat.md/` (plus root `README.md`/`CHANGELOG.md`). **No run was executed:** seed = N/A, rulesetId = N/A, opening scenario = N/A, horizon = 365 days as the frozen design constant (`DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`, `TICKS_PER_CROP_YEAR = 1460`; `lat.md/simulation.md:47`). A fixed-seed public-dispatcher probe was **not** run — runtime behavior was **not re-probed** — because tests/probes are forbidden by the operator. No live model provider was invoked. Material claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**; there are no runtime-probed claims in this report.

**Overall verdict: Partially functional.**
- **Technical support: Partially functional.** The core order → prepaid schedule → morning delivery → real-seed-gated planting → once-only consumption → ledger/NAV chain is wired and state-derived. Two advertised gates are inert (refuse requirement can never activate; planting-side refuge check unreachable), the seed supplier has no live shock/strike path, the primary observation hides pending seed deliveries, and `relicense_seed` is non-idempotent.
- **Economic viability: Not verifiable from source alone for this persona.** Source arithmetic shows the path is not impossible (seed is cheap relative to 10M-cent opening capital; prepaid and inventory settle at par in NAV), but the 0.9 standing fill and inert shocks change the economics. No claim of persona profitability — neither generic reference profitability nor one seed is evidence for this persona.

## Stage documents (one per prompt §3 stage)

| Stage | File | Verdict | Open findings |
|---|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partially functional | SS-06 |
| 2. Ordering | [02-ordering.md](02-ordering.md) | Fully functional (with economic caveats) | SS-08 |
| 3. Refuge | [03-refuge.md](03-refuge.md) | Not functional | M-64-2, M-64-3, SS-09 |
| 4. Shocks | [04-shocks.md](04-shocks.md) | Not functional for seed | SS-05, SS-08 |
| 5. Caps | [05-caps.md](05-caps.md) | Fully functional (with caveat) | SS-08 |
| 6. Stewardship | [06-stewardship.md](06-stewardship.md) | Fully functional | SS-07 |
| 7. Profit | [07-profit.md](07-profit.md) | Partially functional / not verifiable economically | SS-08 |

## Cross-cutting

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, each with exact file/symbol fix and positive/negative regression scenarios.
- [verification.md](verification.md) — gate-by-gate verification, evidence classes, resolved-since-prior-audit subsection, and limits of this source-only audit.

## Finding summary

| ID | Severity | Title |
|---|---|---|
| SS-05 | High | Seed has no live supplier shock/strike/rationing path |
| M-64-2 | Medium | `programmeRequiresRefuge` can never activate — order-time refuge gate inert |
| M-64-3 | Medium | Planting-side refuge check unreachable |
| SS-06 | Medium | `get_observation` hides pending seed deliveries (`input_order` vs `input_delivery`) |
| SS-07 | Medium | `relicense_seed` charges the 50,000c fine repeatedly (non-idempotent) |
| SS-08 | Medium | Default 0.9 standing fill undisclosed; ETA notice mislabels it as rationing |
| SS-09 | Low | `lat.md/tools.md` refuge description overstates the gate |

Counts by severity: **Critical 0, High 1, Medium 5, Low 1.**

## Resolved since prior audit (do not re-report open)

- **M-64-1 (resolved).** `src/farmbench/engine/systems.ts#catalogSystemOptions` (lines 75–113) now unconditionally creates the supply-shock tick system when `catalog.supplyShocks` exists (`const shocksEnabled = true`), and is called by both the dispatcher (`runner/dispatcher.ts:437`) and the façade (`engine/facade.ts:305`). The prior note about `realism_v1` / positive `runConfig.shockFrequencyMultiplier` no longer describes current source. Whether a shock actually affects *seed* is a separate, open matter (SS-05).
- **SS-01 (resolved).** Seed is consumed once at work-order binding via `engine/input-market.ts#consumeSeedInventoryForPlantOrder` (lines 1489–1548, `ALREADY_CONSUMED` guard at 1497), called from `registry-work-order-planting.ts:1673` and `engine/scheduler/index.ts:1448`.
- **SS-04 (resolved).** Fill is engine-derived in `engine/input-market.ts#placeInputOrder` (lines 676–740) from the category cap, persisted stock, supplier standing and shocks; caller `supplierStockUnits` is ignored and echoed (lines 682–683, 1021).
