# Verification

Re-derived from current source on 2026-12-29 for
`prompts/plan-prompt/seams-03-manure-digester-power-nutrient.md`.

## Fixed parameters

| Parameter | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` |
| Opening scenario | `createOpeningState` — `F-001` 40 ac, 60 layer head (below `DIGESTER_MIN_HEAD=100`), 10,000,000c cash |
| Horizon | 365 days; second year evaluated for repeatability |

Runtime probe: **not performed** (operator authorization was not supplied). Everything
below is `source-verified` unless explicitly labelled `historical`.

## Evidence-class ledger

| Class | Count | Notes |
|---|---|---|
| `source-verified` | all rows | read/traced in current tree |
| `runtime-probed` | 0 | no dispatcher probe executed |
| `committed-artifact` | 0 | not relied on for current status |
| `historical` | prior F1–F8 IDs only | re-checked against current source |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/diversified-enterprises.ts#buildDigester` | yes | yes | yes | 4 |
| `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` | yes | yes | yes | 3 |
| `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` | yes | yes | yes | 3 |
| `src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents` | yes | yes | yes | 3 |
| `src/farmbench/engine/soil.ts#applyNutrients` | yes | yes | yes | 19 |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | 41 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |
| `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG` | yes | yes | yes | 2 |
| `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/events.ts#compoundLossFactor` | yes | yes | yes | 3 |

## Source files cited

- `src/farmbench/engine/credit.ts` — present
- `src/farmbench/engine/crop-zones.ts` — present
- `src/farmbench/engine/diversified-enterprises.ts` — present
- `src/farmbench/engine/events.ts` — present
- `src/farmbench/engine/insurance-engine.ts` — present
- `src/farmbench/engine/lender.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/soil.ts` — present
- `src/farmbench/engine/strip-trials.ts` — present
- `src/farmbench/engine/waste-system.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/enterprise-economics.md#Ancillary income` | yes |
| `lat.md/enterprise-economics.md#Final energy settlement guards` | yes |
| `lat.md/crops.md#Nutrients and fertilizer` | yes |
| `lat.md/environmental-systems.md#Manure storage and valorization` | yes |
| `lat.md/scoring.md` | yes |

## Summary

- Anchors checked: 10
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes: 0

## Live call-path matrix (TOOL_REGISTRY → engine → state)

| Public tool | Registry entry | Handler | Engine authority | Persisted state | Evidence |
|---|---|---|---|---|---|
| `build_digester` | `diversification.ts:361-383` (`markets`, `M/A/E`) | `buildDigester(state, clock)` | `diversified-enterprises.ts:1331-1464` | `ledger` (equipment/cash; losses/accounts_payable), `structures[]`, `extendedSystems.diversified.digesters[]`, `finance.cashCents` | source-verified |
| `settle_biogas_revenue` | `diversification.ts:386-417` (`markets`, `M/A/E`) | `settleBiogasRevenue(state, clock)` | `diversified-enterprises.ts:1467-1634` | `ledger` (cash/other_income; inventory/other_income; fertilizer/cash ×2), `inventory[]` digestate lot, `digesters[].lastSettledYearIndex`, `finance.cashCents` | source-verified |
| `apply_digestate` | `diversification.ts:420-457` (`markets`, `M/A/E`) | `applyDigestate(state, fieldId, clock)` | `diversified-enterprises.ts:1822-1931` | `inventory` (lot consumed), `ledger` (fertilizer/inventory), `fields[].soil` via `applyNutrients`, `residueKgHa`, `lastDigestateDay/YearIndex` | source-verified |
| `sell_power_export` / `settle_power_export` | `diversification.ts:337-357` (`markets`, `M/A/E`) | `settlePowerExportTool` (`diversification.ts:126-173`) | `power-system.ts#settlePowerExport` (`:741-866`) | `ledger` (cash/other_income), `extendedSystems.power` meter/credit sequence, `finance.cashCents` | source-verified |
| `get_enterprise_status` | `diversification.ts:460-620` (`markets`, `*`) | inline read | reads `diversified`, `inventory`, `livestock`, `structures` | none (read-only) | source-verified |
| `retire_enterprise` | `diversification.ts:701-810` (`markets`, `M/A/E`) | `retireDiversifiedEnterprise` | `diversified-enterprises.ts:1640-1820` | removes digester + structure; discharges `accounts_payable`; pays disposal; `ledger` cash/equipment | source-verified |

## Negative evidence (things that do not exist)

| Claim | Result | Evidence |
|---|---|---|
| Night/scheduler caller for biogas settlement | none | `rg "settleBiogasRevenue\|buildDigester\|applyDigestate"` finds only `tools/registry/diversification.ts` outside the engine |
| Digestate alert in `observe-alerts.ts` | none | no `digestate`/`digester` match in `observe-alerts.ts` |
| `apply_digestate` in `REQUIRED_TOOL_ARGS` | none | `tools/registry.ts:505-628` |
| `applyDigestate` calling manure setback/winter gates | none | `diversified-enterprises.ts:1822-1931` has no `manureSetbackCheck`, `isWithinProvisionalWinterManureBan`, `manureWinterSpreadAssessment` |
| `digestate` lot in `observe-views.ts` `energyExport.digesters[]` | no lot field | `observe-views.ts:2633-2678` |
| `power_export` guard in `powerExportLienBlock` | not guarded; only energy-site ids | `diversification.ts:84-100` comment says the meter id is not a collateral |
| Inventory id uniqueness invariant | none | `state/invariants-foundation.ts:139-176` validates seams only |

## Source-derived arithmetic (no runtime claim)

Constants (`diversified-enterprises.ts:316-324`): `DIGESTER_CAPITAL_CENTS=2,000,000`,
`DIGESTER_ANNUAL_REVENUE_CENTS=1,000,000`, `DIVERSIFIED_RESALE_SHARE=0.6`,
`DIVERSIFIED_DECOMMISSION_SHARE=0.1`, `DIGESTATE_KG_PER_HEAD_PER_SEASON=10`,
`DIGESTATE_VALUE_CENTS_PER_KG=2`, `DIGESTATE_HANDLING_COST_CENTS_PER_KG=1`.

| Quantity | Value | Source |
|---|---|---|
| Advertised `digesterNavDeltaCents()` | 1,000,000 + 1,200,000 − 2,000,000 − 200,000 = **0** | `:1297-1306` |
| Direct NAV after build | 1,200,000 − 2,000,000 cash − 200,000 payable = **−1,000,000** | `:1390-1445`, `scoring.ts:852-930,1676` |
| Digestate at 100 head | 1,000 kg, value 2,000c, handling 1,000c | `:1513-1515` |
| Net cash effect of `settle_biogas_revenue` | +1,000,000 − 2,000 (production basis) − 1,000 (handling) = **+997,000** | ledger postings `:1520-1580` |
| NAV after settle + apply | build −1,000,000; settle +999,000; apply −2,000 inventory = **−3,000** | `:1520-1610`, `:1870-1903` |
| Digestate N on a 40-acre field | appliedKg = min(lot, 40) = 40; `nitrogenKgHa = round(40×0.075) = 3` kg/ha | `:1866-1903` |

## Post-remediation notes (status re-derived)

Resolved in current source:

- Feedstock gate `DIGESTER_MIN_HEAD` and single live digester with one-time capital (`buildDigester`).
- `byproductSaleGate` blocks digestate relabelling; callers at `settlement-guard.ts:87`,
  `markets-specialty.ts:929`, `market-channels.ts:509`, `market-system.ts:1731`,
  `observe-views.ts:1712`.
- `DIGESTATE_HANDLING_COST_CENTS_PER_KG` exported at `diversified-enterprises.ts:324`.
- Metered export applies `powerExportLienBlock` and ignores caller price/kWh
  (`diversification.ts:126-173`).

Still open at audit time (2026-12-29): F1 (retire+rebuild double settlement / duplicate
lot id), F2 (N-only, field-size kg/ha), F3 (no setback/winter gates), plus the lower
findings in [findings-and-fixes.md](findings-and-fixes.md). All are now implemented and
verified — see below.

## Post-implementation verification (2027-01-02)

All commands were run from `/workspace/farmer-bench` on the working tree.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/seams-manure-digester-power-nutrient.test.ts` | 7 pass, 0 fail (new F1/F2/F4/F6/F7/F8 regressions) |
| `bun test tests/unit/biogas-entity-readiness-fixes.test.ts` | 9 pass, 0 fail (F3/F5/F9/F10 regression coverage) |
| `bun test tests/unit/biogas-sales-readiness.test.ts` | 9 pass, 0 fail |
| `bun test tests/energy-settlement.test.ts` | 6 pass, 0 fail |
| `bun test tests/unit/final-finance-energy.test.ts` | 7 pass, 0 fail |
| `bunx biome check src/farmbench/engine/diversified-enterprises.ts src/farmbench/tools/registry/diversification.ts tests/unit/entity-readiness/seams-manure-digester-power-nutrient.test.ts` | 0 errors, pre-existing warnings only |

Shared-tree failures encountered on unrelated suites (not caused by this seam):
`tests/unit/engine/enh-energy-lifecycle.test.ts` (1 fail: power export
`NO_POWER_EXPORT` vs `ALREADY_SETTLED`), `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`
(2 fail, same power-export drift), `tests/unit/tools/registry-inventory.test.ts`
(1 fail: tool-union mismatch from concurrent worker registrations). These were not
modified.

Not run because not required / environment-limited: whole-repo `bun run types`,
`bun run golden:update`, `bun run reference:year`, `bun run api:manifest`.
