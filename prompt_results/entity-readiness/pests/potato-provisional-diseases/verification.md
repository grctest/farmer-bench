# Verification — `potato_pvy` / `potato_blackleg`

## Persona and configuration

- Seed: `1` (declared; **not executed**).
- Ruleset: `realism_v1`; opening scenario: canonical `standard`; horizon: 365
  days / 4 phases / 1,460 ticks, plus a second-season persistence question.
- Perspective: AI agent growing potato with two provisional diseases behind late
  blight, checking provenance, surfacing each disease through scouting, and
  distinguishing advisory figures from realised loss.

## What was read (design intent)

- `prompts/plan-prompt/pest-07-potato-provisional-diseases.md` — read in full.
- Non-test Markdown directly under `lat.md/`; focused on
  `lat.md/precision-agronomy.md` (Pest pressure, Beneficial insects, Vertebrate
  pests, Seeded pressure, Reachability and shared authorities), with cross-checks
  against `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/compliance-trade.md`,
  `lat.md/enterprise-economics.md`, `lat.md/scoring.md`, `lat.md/finance-night.md`,
  `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`,
  `lat.md/tools.md` via targeted search for pest/potato/provisional claims.
  `lat.md/tests/**` and `lat.md/.cache/**` were excluded.
- Root `README.md` (read in full) and `CHANGELOG.md` (searched; no entity-specific
  pest claims relevant to this audit).

## What was read (current source — source-first)

- `src/farmbench/engine/pests.ts` (full): `PEST_PROFILES` 339–507 (late blight
  427–441, disclaimer comment 442–444, PVY 445–459, blackleg 460–475),
  `profileForCropState` 517–564, `treatmentProfileForGuild` 586–618,
  `pestProfileIdsForPressure` 627–661, `sclerotiniaDiseasePressure` 669–690,
  `pestCropValueCentsPerAcre` 701–711, `pestSettledValueFactor` 713–726,
  `pestObservationAlerts` 735–800, `pestSettlementEconomics` 820–847,
  `pestDegreeDaysForDay` 850–872, `leafWetnessHours` 878–903,
  `diseaseInfectionPressure` 970–1003, `pestDegreeDayPressure` 1007–1025,
  `pestAdvisoryPressure` 1027–1046, `pestTreatmentDecision` 1065–1121,
  `economicThresholdPressure` 1124–1161, `pestDailyGrowth` 1164–1210,
  `pestLossBand` 1234–1286, `projectResistanceTrajectory` 1294–1329,
  `CROP_SPRAY_WINDOWS`/`cropSprayWindowAlert` 1351–1457.
- `src/farmbench/engine/agronomy.ts`: `fieldMoaResistance` 623+,
  `weedCompletionCharges` 776–839, `fieldPestSuppression` 844–856,
  `pestPressureComponents` 889–997, `fieldPestQuality` 1021–1108,
  blight pressure/quality stamp 1541–1570, settled profile resolution
  1663–1678, night tick fold 1715–1758, settle stamp 2067–2078.
- `src/farmbench/engine/crop-zones.ts` 1913–1946; `crop-completion-harvest.ts`
  290–352, 1106–1122, 1165–1188, 1348–1398, 1580.
- `src/farmbench/engine/application-constraints.ts` (`resistanceFactorAfterSpray`
  1785+, `sprayDriftDecision` 40, `DUPLICATE_SPRAY`/`LABEL_RATE_EXCEEDED`),
  `beneficials.ts` (catalog 21–54, gates 306–378), `wildlife.ts` (32–84, 504+).
- `src/farmbench/tools/registry/field-work-advisory.ts` (full),
  `field-work.ts` (spray/scout/release handlers), `field-work-resistance.ts`,
  `info-economy.ts`, `observe-alerts.ts`, `observe-views.ts`, `observe.ts`,
  `registry-work-orders.ts`, `work-order-label-checks.ts`, `registry.ts`.
- `src/farmbench/engine/tick.ts`, `scoring.ts`, `state/invariants.ts` (static
  trace only), and `src/farmbench/catalog/provisional.ts` / `source-register.ts`.
- Caller enumeration: greps for every named helper across `src/` to establish
  which have production callers.

## Committed-artifact / historical evidence (not status-establishing)

- Prior report in this folder (`README.md`, `findings-and-fixes.md`, `stages.md`,
  `verification.md`) treated as a **historical lead only**; its conclusion is
  re-derived from source, not adopted.
- `tests/unit/engine/finaleng-pest-economics.test.ts:49-69`,
  `tests/unit/final-pest-economy.test.ts:67-83`,
  `tests/unit/biofixes-weeds.test.ts:214-216`,
  `tests/unit/entity-readiness/crops-potato.test.ts:285-286` — read, not run.
- Sibling audits (`potato-late-blight`, `white-mould`,
  `prompt_results/consequences/crops/potato/gate-04-propagating.md`) consulted
  only as leads; all current findings were re-derived from source.

## Not done

- **No tests or test commands** (`bun test`, `npm test`, check chain, CI).
- **No fixed-seed dispatcher probe** — explicitly skipped per operator; runtime
  behavior was not re-probed.
- No live model provider / LLM API; no code, test, catalog, config or `lat.md/`
  modification.
- No season replay: no 365-day or second-season execution, so no runtime success,
  harness-fault absence, or entity profitability is claimed.

## Evidence-class legend applied

- **source-verified** — derived from current `src/` files and symbols.
- **committed-artifact** — tests/prior committed reports quoted as corroboration.
- **historical** — earlier audit content used only as a lead.
- **not re-probed** — runtime behaviour not executed this audit.

## Result summary

Overall **Partially functional**; technical support for the entity's simulated
loop is **not functional** while advisory disclosure is partially honest;
economic viability **not established / not verifiable**. Findings: 3 High
(PP-01/02/03), 3 Medium (PP-04/05/06), 2 Low (PP-07/08). No Critical finding:
no state corruption, money mint, harness crash or core-loop blocker for the
simulator as a whole was identified (the entity loop itself is absent, which is
captured as High "advertised capability dead"). Resolved-since-prior-audit items
are in `findings-and-fixes.md`.
