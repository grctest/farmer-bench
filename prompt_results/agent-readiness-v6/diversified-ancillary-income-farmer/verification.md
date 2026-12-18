# Verification record

**Audit header:** seed `1` (designated) - ruleset `realism_v1` - opening `standard` -
horizon 365 days / 1,460 ticks - persona: diversified / ancillary-income farmer - source-only,
runtime **not re-probed** (no dispatcher probe authorized).

## What was read

- **Design docs:** every non-test Markdown page directly under `lat.md/` (including
  `web-client.md`, `operator-dashboard.md` and all domain pages), plus root `README.md` and
  `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded. `plans/` and
  `deferred/` were **not** read.
- **Source:** the seam files named by the prompt and their call sites, including
  `engine/diversified-enterprises.ts` (full 1,660 lines), `engine/power-system.ts` (full 828),
  `engine/ancillary-income.ts` (full 200), `engine/custom-job-market.ts` (full 543),
  `tools/registry/diversification.ts` (full 727), `engine/non-crop-insurance.ts` (relevant
  halves), `engine/programs.ts#nonCropCoverageForAgritourism`,
  `engine/land-enterprises.ts` (enrollment/NAV), `engine/scoring.ts` (NAV collection,
  assembly, environmental-quality, obligations), `engine/state/invariants-extra.ts`
  (`assertDiversifiedState`, `assertLeverageState`), `engine/state/invariants.ts` (hub call
  sites), `tools/registry.ts` (assembly and schema narrowing), `runner/tool-validation.ts`,
  `runner/dispatcher.ts` (invoke/commit paths), `engine/finance-system.ts`,
  `engine/finance/obligations-night.ts`, `engine/finance/lending-night.ts`,
  `engine/finance/compliance-night.ts`, `engine/finance/structure-wear-night.ts`,
  `engine/automation.ts` (power night), `engine/agronomy.ts` (energy exclusions),
  `engine/observe.ts`/`observe-views.ts` (diversified/energy slices),
  `engine/market-system.ts` (byproduct gate), `engine/markets-specialty.ts` and
  `engine/market-channels.ts` (byproduct gate), `tools/registry/structures.ts`
  (`structureInUse`), `tools/registry/insurance.ts` (non-crop tools),
  `tools/registry/operations.ts` (`get_power_status`), `tools/registry/market-channels.ts`
  (custom job tools), `tools/registry/finance.ts` (`post_custom_offer`,
  `record_ancillary_income`), `engine/machinery.ts` (structure condition write),
  `engine/community.ts#adjustNeighbourStanding`, `engine/soil.ts#applyNutrients`,
  `engine/ledger.ts#CHART_OF_ACCOUNTS`, and `tools/input-schema-fallbacks.ts` plus its JSON.
- **Committed artifacts read as dated evidence (not run):** `docs/reference/tools.json` and
  `docs/reference/tools/markets-17.json`; engine tests
  `tests/unit/engine/diversified-enterprises.test.ts`, `tests/energy-settlement.test.ts`,
  `tests/unit/energy-fixes-export.test.ts`, `tests/unit/engine/p1-ancillary-income.test.ts`
  and the custom-work sections of `tests/unit/w4-inputs.test.ts`.
- **Commands:** read-only inspection only - `ls`, `wc -l`, `grep`, `sed`, `awk`, a `python3`
  JSON reader over the committed tool shards, and the `read` tool. No `bun`, no build, no
  test, no provider, no dispatcher probe, no model call.

## Prompt section-4 symbol checklist

`V` = source-verified in current code. `D` = verified against committed docs/artifacts only.
`P` = part of this persona's loop.

| # | Symbol | Status | Note |
| --- | --- | --- | --- |
| 1 | `tools/registry/diversification.ts#diversificationToolEntries` | V P | 12 entries, orders 130-137 |
| 2 | `tools/registry.ts#TOOL_REGISTRY` | V P | one sorted catalog; duplicate names throw at load |
| 3 | `tools/registry.ts#exportToolSchemas` | V P | exports `providerVisibleTools()`; used for F18-02/03/04 |
| 4 | `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | V P | read via the TS module and the JSON table |
| 5 | `engine/diversified-enterprises.ts#hostAgritourism` | V P | season/head/owner-hour/insurance/cap gates |
| 6 | `engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS` | V P | four offerings |
| 7 | `engine/non-crop-insurance.ts#policyActive` | V P | day + optional year context |
| 8 | `engine/diversified-enterprises.ts#convertFieldToEnergy` | V P | F18-12, F18-16 |
| 9 | `engine/diversified-enterprises.ts#settleEnergyContracts` | V P | F18-13 |
| 10 | `engine/power-system.ts#settlePowerExport` | V P | once-key and grid gate |
| 11 | `engine/power-system.ts#powerExportQuoteCents` | V P | meter-derived quote |
| 12 | `engine/diversified-enterprises.ts#buildDigester` | V P | herd/structure/liability |
| 13 | `engine/diversified-enterprises.ts#settleBiogasRevenue` | V P | F18-14, F18-23 |
| 14 | `engine/diversified-enterprises.ts#applyDigestate` | V P | F18-15 |
| 15 | `engine/soil.ts#applyNutrients` | V P | delegates to `applyNutrientFlux` |
| 16 | `engine/ancillary-income.ts#ancillaryIncomeCents` | V P | one gross helper |
| 17 | `engine/ancillary-income.ts#phaseAncillaryCapCents` | V P | 6,000/9,000/4,500/3,000 |
| 18 | `engine/ancillary-income.ts#ancillaryDominanceGuard` | V P | annotation; caps do the blocking |
| 19 | `engine/ancillary-income.ts#customWorkMarginCents` | V P | used only for the result field |
| 20 | `engine/ancillary-income.ts#customWorkLateLiabilityCents` | V P | F18-08 |
| 21 | `tools/registry/finance.ts#financeToolEntries` | V P | `post_custom_offer`, `record_ancillary_income` |
| 22 | `engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents` | V P | condition-scaled resale |
| 23 | `engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents` | V P | record sum |
| 24 | `engine/state/invariants-extra.ts#assertDiversifiedState` | V P | F18-22 |
| 25 | `engine/agronomy.ts#createAgronomySystem` | V P | energy exclusions on both paths |
| 26 | `engine/scoring.ts#scoreFarmRun` | V P | dual-basis NAV |
| 27 | `engine/scoring.ts#environmentalQualityBreakdown` | V P | structure condition, standing |
| 28 | `engine/land-enterprises.ts#landEnterpriseNavBucket` | V P | memo bucket excluded from total |
| 29 | `engine/finance-system.ts#createFinanceSystem` | V P | Night composer; non-crop premium sweep |
| 30 | `engine/observe.ts#buildObservation` | V P | relevant slices only; the 4,826-line owner was not read end to end |
| 31 | `engine/state/invariants.ts#assertStateInvariants` | V P | hub call sites for diversified/leverage/sub-seams |
| 32 | `runner/dispatcher.ts#invokeTool` | V P | guard order, code registration, commit; the 1,858-line file was read at the relevant symbols |

## What was not verified

- **No runtime behaviour.** Nothing was dispatched, ticked or scored. Claims that an order
  activates, that a 365-day run reaches terminal state, or that a persona profits remain open.
- **No tests.** The prompt and the operator both forbid `bun test` and the full check chain.
- **No live provider or dispatcher probe** (not authorized).
- The full `observe.ts` (4,826 lines), `scoring.ts` (1,937), `invariants-extra.ts` (3,459),
  `dispatcher.ts` (1,858) and `finance.ts` (3,200+) were inspected at the relevant symbols only,
  not line by line.
- No web-client or dashboard flow was executed; those docs were read for context only.
- Prior `agent-readiness*` / `code-quality*` reports were not consulted before findings were
  formed (the prompt allows them only as leads); the prompt's implementation notes were treated
  as historical.

## How the findings would be confirmed at runtime (if authorized later)

1. F18-02/F18-03/F18-04: read `exportToolSchemas()` and assert the required keys; then dispatch
   the native-shaped calls on seed 1.
2. F18-05: accept a late custom job and compare `cashCents` delta with the returned
   `netCents`; assert the ledger entry balances.
3. F18-06: accept the same offer twice through the dispatcher and assert
   `harnessErrors` stays empty and the second code is a rejection.
4. F18-07/F18-09: post two offers and accept both in one phase; assert the second records 0
   once the phase cap is consumed, and that the combined season total never exceeds
   4,000,000c.
5. F18-10/F18-11: two same-day record calls on one completed harvest order; a 40-unit offer
   with no `ownerHours`.
6. F18-12: convert a field carrying a perennial block and assert refusal.
7. F18-13: convert on day 300 and settle on day 365 with a fixed weather source; compare with
   a day-1 site.
8. F18-14: settle biogas on day 1 and compare with `settlementDueDay`.
9. F18-15: retire the digester with digestate on hand and try to apply it.
10. F18-16: compare the `structures`/`equipment` account balances before build and after
    retirement.
