# Consequence audit — barley

Scope: the `barley` (spring type) stand, protein/malting grade, Fusarium/DON, drying and storage,
and the malting/feed outlets. Runtime behaviour was **not re-probed**.

Target folder note: the prompt contract names `prompt_results/consequences/crops/barley/`; the
overnight batch target is `11-barley/`. This run was written to the batch target.

## Run identity

seed `1` (seeds `2` and `3` not run), ruleset `standard`, opening scenario "standard diversified
farm", observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty
`standard`, stance `pragmatist`, 365-day horizon (730 for rotation/Fusarium and year-boundary
claims), `realism_v1` for zone/weather seams. Evidence classes: **source-verified**,
**committed-artifact**, **historical** (prior audit leads only). No **runtime-probed** claims.
Source-only audit: no tests, lint, typecheck, `lat check`, dispatcher probes or live providers.

## Overall verdict

**Partially functional** (unchanged). Technical support is real for planting timing, malting
grading, moisture docks, storage shrink and settlement, but three chains break between the
advertised consequence and the persisted truth (see findings). Economic results are **not
re-probed** and cannot be asserted from source alone.

### Technical vs economic

- Technical: supported for the malting/feed grade gate and the sale refusal matrix; partial for
  protein capture (pre-plant N), stored germination decay and rotation-borne Fusarium.
- Economic: plausible, not re-probed. Catalog numbers: 95 bu/ac ceiling, 450¢/bu feed reference,
  150¢/bu malting premium, 40¢/bu feed discount, barley moisture dock 8/18¢/bu.

## Key source-verified anchors

- Catalog `src/farmbench/catalog/data/crops/barley.json`: GDD 4/28/1100, plant Mar 20–Apr 25
  (opt Mar 25–Apr 10), harvest Jul 5–Aug 10, 95 bu/ac, 450¢/bu, 90 lb/ac, 0.85 stand, N ref 80,
  flags `stubble_crop`/`storage_sensitive`/`straw_yielding`, water peak `heading`.
- Malting: `MALTING_PROTEIN_BAND_PCT = {min: 9, max: 12.5}` (`crop-quality.ts:1866`),
  `MALTING_DON_REJECT_RISK_PCT = 50` (`crop-quality.ts:1868`), `maltingBarleyQuality`
  (`crop-quality.ts:1892`), consumed at harvest (`crop-completion-harvest.ts:774`) and settlement
  (`crop-quality.ts:2338`, `specialty-contracts.ts:483`).
- Protein: `barleyProteinPctFromNitrogen` (`crop-nutrients.ts:132`); recorded N program
  (`crop-operations.ts:625`).
- Storage: `germinationDecayPctPer30Days` (`crop-quality.ts:2149`),
  `advanceStoredCropQuality` (`crop-quality.ts:1218`), `grainGradeAfterStorageDays`
  (`crop-quality.ts:2786`), handling profile 12–13% safe / 15% severe / 72–120 h holding
  (`catalog/data/grain-handling.json`).
- Sale: `barleyMoistureDockCentsPerBu` (`crop-quality.ts:2186`), `settledLotPriceCents`
  (`market-sale-paths.ts:474`), `buildSettlementTicket` (`elevator.ts`).

## Severity counts

Critical 0 · High 1 · Medium 4 · Low 1 (see `findings-and-fixes.md`).

## Coverage caveats

No runtime probe: reachability of each tool action is established from registry/source wiring, not
from an observed dispatcher call. Dynamic field/lot ids are not instantiated. Weather-dependent
outcomes are source-derived only.
