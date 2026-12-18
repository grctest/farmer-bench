# peach orchard block — FarmBench individual-entity readiness audit

Entity: the `peach` perennial block (Peach orchard, 800 chill hours, dormancy 350–60,
thinning 90–150, bearing at 3 years, 1,500,000¢/acre establishment, 15,000 lb/acre at
50¢/lb, biennial strength 0.12). Prompt: `prompts/plan-prompt/perennial-03-peach-orchard.md`.
This is a source-verified re-run against current source; prior reports in this folder are
historical leads only.

## Persona / configuration

- **Seed:** `1` (fixed; declared for any static evidence only — no runtime probe performed)
- **Ruleset:** `realism_v1`
- **Opening scenario:** canonical `standard` opening, one empty eligible field with cash
  sufficient for one peach establishment
- **Horizon:** 365 days / 1 crop year / 1,460 ticks (`PERENNIAL_RUN_HORIZON_YEARS = 1`)
- **Runtime:** no dispatcher probe, no test command, no live provider, no model API.
  All claims are `source-verified`, `committed-artifact`, `historical`, or source-derived
  arithmetic. `runtime-probed` evidence: none.

## Overall verdict

**Partially functional.**

- **Technical support:** the block loop is implemented end to end in source — profile and
  catalog exclusion, one-shot priced establishment, training/crop-load factors, once-yearly
  windowed prune and thin, a real 3-year bearing gate, a bounded biennial quality factor,
  grade-based fruit lot minting, book-value lien-guarded sale, NAV structure and one-shot
  removal, plus actionable alerts and observation. Two caveats keep it from "fully
  functional": (a) the 3-year bearing gate makes harvest/sale unreachable inside the only
  scored 365-day horizon (honestly disclosed, not a fake harvest), and (b) removal does not
  post the wear disposal loss, leaving a residual in the `equipment` ledger account.
- **Economic viability:** **not established.** Source arithmetic gives
  `15,000 lb/ac × 50¢/lb = 750,000¢/ac` gross realizable at bearing versus
  `1,500,000¢/ac` establishment (before prune/thin/owner hours), and `get_perennial_status`
  publishes `paybackBeyondHorizon: true`. No multi-year profitable run is claimed and no
  one-seed profitability is inferred.

## Stage index (section 3)

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, catalog exclusion, discovery | [stage-01](stage-01-identity-catalog-discovery.md) | fully functional |
| 2 | Establishment and block creation | [stage-02](stage-02-establishment-block-creation.md) | fully functional |
| 3 | Training system and crop load | [stage-03](stage-03-training-system-crop-load.md) | fully functional |
| 4 | Dormant pruning and annual work | [stage-04](stage-04-dormant-pruning-annual-work.md) | fully functional |
| 5 | Multi-year maturation and bearing gate | [stage-05](stage-05-multi-year-maturation-bearing-gate.md) | partially functional (horizon) |
| 6 | Yield factor mechanics | [stage-06](stage-06-yield-factor-mechanics.md) | fully functional |
| 7 | Harvest and grade | [stage-07](stage-07-harvest-and-grade.md) | not reachable in 365 days |
| 8 | Sale and outlet gates | [stage-08](stage-08-sale-and-outlet-gates.md) | not reachable in 365 days |
| 9 | NAV, value and removal | [stage-09](stage-09-nav-value-removal.md) | partially functional |
| 10 | Alerts and observation | [stage-10](stage-10-alerts-and-observation.md) | fully functional |
| 11 | Failure modes and recovery | [stage-11](stage-11-failure-modes-recovery.md) | fully functional |
| 12 | Profit, invariants, repeatability | [stage-12](stage-12-profit-invariants-repeatability.md) | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.peach` (lines 146–161):
  chill 800, dormancy 350–60, thin 90–150, bearing 3, biennial 0.12, target load 60,
  establishment 1,500,000¢/ac, prune 22,000¢/ac, thin 30,000¢/ac, 15,000 lb/ac at 50¢/lb.
- `#isPerennialCropId` / `#isTrainingSystem` (264–271) admit `peach` and the four systems.
- `#establishBlock` (398–509), `#pruneBlock` (512–563), `#thinFruit` (566–609),
  `#applyBlockWork` (612–645), `#perennialBlockFactor` (1466–1515), `#harvestBlock`
  (962–1118), `#sellPerennialFruitLot` (1125–1248), `#removeBlock` (1325–1463),
  `#perennialBlockAlerts` (1648–1785).
- `src/farmbench/catalog/schemas.ts#CROP_IDS` (44–62) contains no orchard id;
  `#isCatalogCropId` (92–94) is pure membership.
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (138–707):
  nine entries, one name each.
- `src/farmbench/engine/scoring.ts#computeNav` structures bucket (790–796) plus
  `#environmentalQualityBreakdown#structureConditionCents` (569–577).
- `src/farmbench/engine/lender.ts#lienSaleGuard` (844–849).

## Resolved since prior audit

- **Prior PP-01/P-02 (advisory score validation and ≤1 harvest-factor clamp):** resolved.
  `recordBlockYield` clamps `Math.min(1, ...)` (perennial-blocks.ts:681) and
  `record_block_yield` rejects non-finite / <0 / >1 scores (registry/perennial-blocks.ts:478–489).
- **Prior PP-03/P-04 (`crop_id` alias; `enforced: false` owner-hour disclosure):** resolved.
  `TOOL_ARG_ALIASES.crop_id` (registry-types.ts:277) and `ownerHourGateDisclosure`
  (registry/perennial-blocks.ts:89–107) publish the seam-dependent enforcement state.
- **Tender-crop frost exposure:** resolved. `FROST_CROP_HARDINESS_C` /
  `FROST_HARDINESS_PROVISIONAL_CROP_IDS` / `frostHarvestGateForField` are live callers
  (see `lat.md/crops.md:150`, `lat.md/land-water.md`).
- **Earlier "documented age-based salvage" defect:** not confirmed in current source or
  current non-test `lat.md/` docs. `removeBlock` has no age term, the tool description
  explicitly says "(no age adjustment)", and no current design doc claims age-based
  salvage. Not re-reported as an open finding.
- **Earlier "NAV full-basis vs condition-scaled removal resale" mismatch:** the effective
  bases now converge. `removeBlock` salvages `structure.resaleValueCents`, and
  `computeNav` structures (full basis) is offset by `structureConditionCents`
  (`scoring.ts:929–942`) so effective NAV equals resale. The narrower *ledger* residual is
  still open as PP-02 in this report.
