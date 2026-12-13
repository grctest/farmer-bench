# Verification

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current** repository source (`realism_v1` where configurable)
- Opening scenario: **standard diversified farm**
- Horizon: **365 days**
- Runtime: **not re-probed** - no dispatcher probe, no test run, no model provider.

## Design documents read

All 57 non-test Markdown files directly under `lat.md/`, plus root `README.md`
and `CHANGELOG.md`, with focus on `enterprise-economics.md` (Ancillary income,
Diversified enterprises, Final energy settlement guards, Energy lifecycle),
`crops.md` (Nutrients and fertilizer), `environmental-systems.md` (Manure
storage and valorization), and `scoring.md`.

## What was verified (source-verified)

- Tool registration, schemas and handlers for `build_digester`,
  `settle_biogas_revenue`, `apply_digestate`, `sell_power_export`,
  `settle_power_export`, `get_enterprise_status` and `retire_enterprise` in
  `src/farmbench/tools/registry/diversification.ts`.
- Boundary plumbing: `providerVisibleTools`/`exportToolSchemas`
  (`tools/registry.ts:986`, `:1052`), `availableToolsForState`
  (`registry.ts:955-978`), `normalizeToolArgKeys`/`validateToolArgs`
  (`runner/dispatcher.ts:1283-1300`), `invokeTool` (`dispatcher.ts:924-946`).
- Engine chain in `src/farmbench/engine/diversified-enterprises.ts`
  (`byproductSaleGate:304`, `digesterNavDeltaCents:1035`, `buildDigester:1078`,
  `settleBiogasRevenue:1214`, `applyDigestate:1513`,
  `retireDiversifiedEnterprise:1369`).
- Shared nutrient writer `src/farmbench/engine/soil.ts:683-692` and
  `applyNutrientFlux:747-788`.
- Lien guard `src/farmbench/engine/lender.ts:846-873`, `:952-964`, and the
  export-tool caller `diversification.ts:82-146`.
- NAV fold `src/farmbench/engine/scoring.ts` (`collectRawSums:800-880`,
  `structureNavBasisCents:454-462`, `outstandingObligationsCents:1575-1600`,
  `computeNav:1063-1068`).
- Metered export `src/farmbench/engine/power-system.ts:596-748`.
- Manure comparison `src/farmbench/engine/manure-application.ts:135-195`,
  `:500-546`.
- Invariants `src/farmbench/engine/state/invariants-extra.ts:245-330` and the
  absence of an inventory lot-id uniqueness check in
  `src/farmbench/engine/state/invariants.ts`.
- Inventory consumption by id `src/farmbench/engine/storage-logistics.ts:885-931`.
- Collateral resolution `src/farmbench/engine/lender.ts:232-306`, `:710-746`.

## What could not be verified

- Any runtime behaviour: whether a 365-day run reaches terminal state, whether
  the phase clock allows the retire + rebuild sequence in practice, whether
  Night systems run. Source-derived arithmetic proves the NAV and nutrient
  mismatches but cannot prove a dispatcher path succeeds.
- Exhaustive enumeration of every sale outlet for the digestate gate; the four
  inspected paths plus contract delivery are listed in stage 3.
- Full behaviour of `assertDiversifiedState` (read, not executed).
- Profitability of the digester beyond one season: the 365-day horizon reaches
  only `yearIndex` 0, so the second-year return is source-derived only.

## Commands / queries used

Searches with the provided grep tool and `grep -rn`/`sed` reads:

```text
buildDigester|settleBiogasRevenue|applyDigestate|digesterNavDeltaCents|DIGESTATE_|DIGESTER_|BIOGAS_
byproductSaleGate
lienSaleGuard|powerExportLienBlock|release_lien|pay_off_lien|pledgedSaleAllowed
applyNutrients|applyNutrientFlux
computeNav|structureNavBasisCents|outstandingObligationsCents
settlePowerExport|powerExportQuoteCents|power-export-settlement
consumeInventoryQuantity
nextDiversifiedAssetId|biogasSettlementOnceKey|diversifiedLifecycleKey
retireDiversifiedEnterprise|retire_enterprise
assertDiversifiedState
```

No `bun test`, no check chain, no dispatcher or model-provider run, no `lat check`
(the brief forbids it and the batch rules forbid a full check chain).

## Evidence-class summary

| Class | Use |
|---|---|
| source-verified | all stage facts and all eight findings |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | the prompt's resolved notes (decommission NAV omission, handling-cost authority, metered-export lien gate) were re-checked against current source |

## lat.md

No `lat.md/` change was made; this audit only writes reports inside its target
folder.
