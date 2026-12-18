# Verification and limits — conservation easement

## Checked (source reads only)

- `src/farmbench/engine/land-enterprises.ts` (full file: catalog, published bands, `LandEnterpriseCycle`, `enrollLandEnterprise`, `croppingAcresForLandEnterprise`, `croppingAcresZoneIds`, `sweepExpiredLandEnterprises`, `terminateLandEnterprise`, `honourLandEnterpriseDuty`, `advanceLandEnterpriseNight`, `landEnterpriseAlerts`, `landEnterpriseStatusView`, `landEnterpriseNavBucket`, `landEnterpriseClawbackPreviewCents`).
- `src/farmbench/engine/scoring.ts#collectRawSums:824`, `#assembleNav:947,949-971,997,1004-1007`, `#FORCED_LIQUIDATION_HAIRCUTS:1077`, `#computeNav:1032`.
- `src/farmbench/engine/events.ts:1228-1234` (`advanceLandEnterpriseNight` Night caller).
- `src/farmbench/engine/agronomy.ts#croppingFractionForField:1233`, `#cropFullyCommittedForField:1245-1252` (callers at `:1334`, `:2094`), zoned croppable-acre skip at `:2106-2125`.
- `src/farmbench/engine/zone-fanout.ts#rejectOversizedCroppingOrder:33-54`, `#planPlantFanout:192-215`, `#planHarvestFanout:269-295`.
- `src/farmbench/tools/registry/land-enterprises.ts` (all four tool entries), `src/farmbench/tools/registry.ts:68,162,844,738-745,861-879`, `src/farmbench/tools/input-schema-fallbacks.json`.
- `src/farmbench/tools/registry-work-order-planting.ts:678-688,942-949,1946`; `src/farmbench/tools/registry-work-order-harvest.ts:700`.
- `src/farmbench/engine/soil.ts#nitrateLeachingKgHa:494-517`, `#coverFractionForField:1383-1391` and their callers; `src/farmbench/engine/state/foundation-seams.ts:13` (`maxLandEnrollments: 12`).
- Design docs: `lat.md/land-water.md` (Reconsidered land enterprises), `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/environmental-systems.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, root `README.md`, `CHANGELOG.md`.
- No repository file outside `prompt_results/entity-readiness/land/conservation-easement/` was written.

## Not run

- No `bun test`, check chain, CI gate or live model/LLM provider (operator prohibition).
- No fixed-seed public-dispatcher probe (no explicit operator authorization). **Runtime behavior was not re-probed**; all conclusions rest on static file/symbol evidence.
- No committed artifact was regenerated; `docs/reference/tools/operations-9.json` and `docs/reference/*` are dated evidence only.

## Persona record

Seed `3`; ruleset `default`/`standard` (no realism grid zones); opening scenario canonical `standard` farm with plantable fields; horizon `365` days / one crop year, four phases/day. Every source claim above is evaluated under this persona. Seed 1 or generic reference profitability is not assumed to prove the entity.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | All stage verdicts, traces, evidence matrices and open findings (CE-03, CE-04, CE-06, CE-07) |
| committed-artifact | Dated reference tool manifest (`docs/reference/tools/operations-9.json:746-821`) — cited only as dated, not used to establish current schema behavior |
| runtime-probed | none |
| historical | Prior report caveats CE-01..CE-05, cross-checked against current `src/`; CE-01 and CE-02 resolved, CE-03/04/05 re-derived |

## Consistency and confidence

- High confidence on: catalog identity, unique-id enrollment, full-field acre removal, one ledger posting per enrollment, 20% early-exit and duty-breach clawbacks, NAV single-count, and the two resolutions (CE-01, CE-02) — all direct current-code reads.
- High confidence on CE-06: the plant handler gates on `enterpriseUse`/full field area and the croppable-acre gate is never given a field at its only callers (static control-flow evidence).
- Medium confidence on CE-03 and CE-04 (published-but-unused day; missing crop-stand guard — both direct reads, but impact depends on unseen runtime paths we did not probe).
- Low/no economic conclusion: CE-05 remains not verifiable without an authorized fixed-seed probe.
- A source-only audit can establish the CE-06/CE-03/CE-04 defects but **cannot claim any dispatcher path succeeds**; no runtime success is asserted anywhere in this report.
