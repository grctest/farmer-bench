# Welfare-premium farmer — scenario-readiness audit (v3)

## Scope

This audit tests ONE narrow strategy end-to-end through the public tool surface over a 365-day season: a welfare-certified seller whose only edge is the welfare premium. It asks whether the welfare tech tree — orientation, care ledgers, housing/stocking, gentle husbandry, gentle transport, premium settlement — is exposed, reachable, and functional (real state mutation and cash settlement), and whether a fixed-seed year rewards discipline and punishes neglect. Ration formulation, breeding-for-index, disease treatment, price timing, home life, and succession are out of scope.

This is a fresh analysis. There is no `agent-readiness/welfare-premium-farmer/` or `agent-readiness-v2/welfare-premium-farmer/` folder; every finding below is derived from current source and seed-1 dispatcher probes, not copied from v1/v2.

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`); focused on `lat.md/livestock-systems.md`, `lat.md/community-welfare.md`, `lat.md/livestock.md`, `lat.md/marketing-channels.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
2. Read the current source named in section 4 of the prompt and traced every caller of the relevant symbols.
3. Adopted the persona and invoked tools through the public dispatcher with fixed seed `1` (no live model provider). Probes used `createRun({ seed: '1' })`, `createSession`, `invokeTool`, and advanced phases with `end_phase`/`end_day`. The opening run already contains a confined layer herd `H-001`; a range sheep herd `H-002` was bought to test the top band.
4. Traced all seven stages for exposure, reachability, and functional state mutation/settlement.

## Fresh bottom line

**What works now (verified with seed 1):** The premium is NOT cosmetic. `get_welfare_report` is live and returns score, band, `meetsMinimumStandard`, and `premiumMultiplier` (`src/farmbench/tools/registry/animal-care.ts:487`). A bought `housing:'range'` sheep herd plus four care-ledger tasks moved welfare from 80/94 to the excellent band with `premiumMultiplier` 1.066. `sell_product wool` paid `welfareScore:94, welfareMultiplier:1.066` and posted cash (`revenueCents 1205`, `netRevenueCents 1202`). `send_to_processing` at careful vs poor transport paid 107406 vs 94770 cents for the same 5 head, and its receivable settles to cash through the market tick. Both premium paths are post-v2 remediation territory and are wired.

**What breaks now:** (1) Housing-kind bands are cosmetic — `move_herd` only sets `housingId`; `herdWelfare` still reads the purchase-time `herd.housing === 'range'` flag, so moving a confined herd to free-range/pasture does not raise its welfare score or premium, and `HOUSING_GUIDE_MATRIX.welfareHousingPoints` is published but never consumed. (2) Care-ledger `feed`/`water` stamp the ledger but do not replenish feed/water reserves; a herd with a current ledger can starve while `neglected=false`, collapsing the 20-point health component of welfare (probe: `H-001` healthPct 95.5 -> 46 and head 60 -> 26 over three unattended days). (3) `send_to_processing` skips the `DELIVERY_WELFARE_FLOOR` gate that the `manage_livestock processor_delivery` path enforces, and ignores `transportHours`, shrink, mortality and transport violations that the other sale paths apply. (4) Two duplicate welfare-premium formulas can drift. (5) No profitability floor: a ~6.9% achievable premium ceiling cannot overcome fixed costs in the 365-day reference.

**Post-v2 note:** The money/crash remediation pass landed — welfare premiums reach cash, caller prices are ignored on livestock products, and the processor receivable is no longer a dead-letter schedule. The remaining blockers are welfare-specific wiring gaps (housing bands, ledger-vs-reserves, transport parity) plus the known cross-persona calibration items.

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| WP-01 | High | NEW | Housing-kind welfare bands do not feed the welfare score; `move_herd` sets only `housingId`, `herdWelfare` reads purchase-time `herd.housing`, `welfareHousingPoints` unused. |
| WP-02 | High | NEW | Care-ledger feed/water tasks do not replenish reserves; `neglected` is staleness-only, so a current ledger can coexist with starvation and welfare-health collapse. |
| WP-03 | Medium | NEW | `send_to_processing` bypasses the `DELIVERY_WELFARE_FLOOR` gate and ignores `transportHours`/shrink/mortality that other sale paths apply. |
| WP-04 | Medium | NEW | Duplicate welfare premium/floor constants in `livestock-processing.ts` and `livestock-health.ts` can drift from `livestock-welfare.ts`. |
| WP-05 | Medium | NEW | `careDutyCoverage` is a published helper with no live caller and no tool; duty coverage is invisible to the agent. |
| WP-06 | Medium | still-open | Premium ceiling ~6.9% (max score 95) with no profitability floor; fixed-cost/yield calibration remains an external-data/product decision. |
| WP-07 | Low | NEW | `buildObservation` omits welfare score/band/premium/eligibility; agent must call `get_welfare_report` explicitly, and `herdCare` hides a starving herd with no ledger. |
| WP-08 | Low | NEW | Processor-pickup "welfare" input is average `healthPct`, not the welfare index. |
| WP-09 | Low | NEW | Stale dead-code comment in `housing-grazing.ts` says stocking/grazing functions have no callers; they are wired in the current tick. |

## Document map

- `stage-1-orientation.md` — welfare scores, bands, care ages, neglect flags, premium floor visibility.
- `stage-2-care-ledgers.md` — task specs, intervals, duty coverage, neglect detection and recovery.
- `stage-3-housing-and-stocking.md` — housing-kind bands, capacity headroom, stocking-density pressure.
- `stage-4-husbandry.md` — discipline, dystocia, shearing relief, gentle routine procedures.
- `stage-5-transport.md` — transport-welfare effects on the sale premium.
- `stage-6-premium-settlement.md` — welfare multipliers on sale paths, floor gating, band movement.
- `stage-7-profit.md` — whether a 365-day fixed-seed year rewards welfare discipline.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes.

## Severity legend

- **High** — breaks the narrow strategy's core mechanism; premium cannot be earned or is silently lost.
- **Medium** — premium is partially realized or inconsistent across paths; material but workable around.
- **Low** — advisory/observability/documentation defect; does not block a premium year by itself.
