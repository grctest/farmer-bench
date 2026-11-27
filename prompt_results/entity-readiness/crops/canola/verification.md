# Verification — `canola` entity audit

## Method

1. Read the full prompt (`plan-prompt/crops-08-canola.md`) before any source work.
2. Read every non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`, for design intent only. The implementation map used was `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` (plus `tool-domains.md`). `plans/` and `deferred/` were not used to establish current status.
3. Formed findings from current `src/` first (`lat search` returned no results without an LLM key, so `lat locate`/direct reads and targeted `grep`/`read` were used). Prior audit folders were not consulted for status.
4. Traced each named helper from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV/invariants, checking live callers, duplicate registrations, schema parity, caller-controlled economics, units/integers, ID uniqueness, phase/horizon and tick persistence.
5. Applied all seven gates to each of the 13 stages and ranked findings.

## Evidence policy

- **source-verified** — read directly from current `src/`; the dominant class here.
- **committed-artifact** — `README.md:3`, `CHANGELOG.md:5`, `lat.md/validity-evidence.md:11` cite `docs/reference/scripted-year-baseline.json`; whole-farm, not canola-specific, and not re-run.
- **historical** — prior audit prose; not used to assert current status.
- **runtime-probed** — none. Dispatcher probes were not authorized; no `bun test`, full check chain, live provider or reference-year script was run. No runtime success (or runtime-confirmed crash) is claimed.

Persona configuration recorded (not executed): seed 3, ruleset `standard`, shipped default opening scenario, 365-day/1460-tick horizon. Seed 1 profitability is not assumed representative.

## Coverage

| Artifact | Covered |
|---|---|
| Design docs | All 64 non-test `lat.md/*.md` files + `README.md` + `CHANGELOG.md` read |
| Stage documents | 13 (`stage-1-*` … `stage-13-*`), each with evidence matrix, full trace, seven-gate table and separate technical/economic verdict |
| Findings | `findings-and-fixes.md`: 18 ranked findings (0 C / 4 H / 9 M / 5 L), each with exact file/symbol fix and positive/negative regression scenarios |
| Prompt §4 symbol checks | All named symbols located with file:line; live callers checked; unwired helpers reported (`specialtyCropEconomicsBand`, `nitrogenStressFactor`, `lodgingLossFactor`, `siloHeatingLossBu`, `withinPlantingWindow`, `withWetHoldingClockAtHarvest`) |
| Guardrails | Scope kept to canola and its direct dependencies; sibling `entity-readiness/` folders untouched; no source/tests/catalog/config/`lat.md/` modifications |

## Key source-verified checks

- Catalog identity: `catalog/data/crops/canola.json:2-103`; `catalog/crops.ts#loadCropCatalog:10`, `#findCropDefinition:165`; `catalog/schemas.ts#CROP_IDS:43`; `catalog/seed-populations.ts#seedPopulationForCrop:207` (5.5 lb/ac × 110,000 seeds/lb, band :109).
- GDD/units: `catalog/crops.ts#assertCanonicalGddUnits:54`; `core/units.ts#GDD_FAHRENHEIT_PER_CELSIUS_DAY:171`; `phenology.ts#gddForDay:254`, `#stageForGdd:280`.
- Pollination live path: `bees.ts#CROP_POLLINATION:457` (canola 0.5 hives/ac / 0.7 sensitivity), `#pollinationFactor:498`; `agronomy-field-weather.ts#canonicalPollinationFactor:8`; `agronomy.ts:722,1330`; `crop-completion.ts:1129`.
- Legume-credit boundary: `crop-quality.ts#refinedRotationQualityFactor:354-355` (broad legume-predecessor +2%, no successor gate) — CAN-01; N credit gated for cover termination only (`crop-completion.ts:771`).
- Specialty-oil catalogue: `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:584-693` (no canola) — CAN-02.
- Test weight: `crop-quality.ts#grainTestWeightBand:864-883` (`grain` class only, fallback 56) — CAN-03.
- Rotation/crust: `crop-zones.ts:1289-1304`, `timing-curves.ts#REPLANT_TRIGGERS:397-408` — CAN-04.
- Stand fraction: `crop-completion.ts:467-470,584` vs `canola.json:39` — CAN-05.
- Sale trust boundary: `market-sale-paths.ts#settledLotPriceCents:108-182`; `markets-tool-sell-spot.ts:142-151,397-432`; `market-system.ts#saleGate:985-1094`.
- Night storage: `market-system.ts:233,326,336,355-405`; `drying.ts#grainNightShrinkLoss:236`; `storage-logistics.ts#siloHeatingRisk:455`.
- NAV/invariants: `scoring.ts#scoreFarmRun:813` (inventory :452, receivables :488); `state/invariants.ts#assertStateInvariants:89`; `ledger.ts#postLedgerEntry:132`.

## Not verified / limits

- No dispatcher run: reachability under the opening phase locks, terminal-state completion, idempotency under load, and a canola-specific fixed-seed NAV counterfactual are source-plausible but **not runtime-proven**.
- Paid-hive payback, 0.65-stand yield response and no-legume-credit NAV response require a paired counterfactual; **not verifiable from source**.
- The published reference profitability is whole-farm and was not re-derived; seed 1 is documented unprofitable.
- Findings about unwired helpers are source proofs that a path is absent; they are not claims that a dispatcher call would fail.

## Post-task checklist

- No implemented functionality, architecture, tests or behavior was changed, so `lat.md/` required no snapshot update.
- `lat check` was run as required by `AGENTS.md`. It reports **18 pre-existing errors** (broken links in `lat.md/environmental-sales-remediation.md`, `lat.md/livestock-systems.md`, `lat.md/machinery-labor.md`, `lat.md/v6-remediation.md`; stale `@lat:` refs in three test files; two missing index entries in `lat.md/lat.md`; and >250-character leading paragraphs in `lat.md/plan-prompts.md` and `lat.md/scoring.md`). None is caused by this audit, which wrote only under `entity-readiness/crops/canola/`, and the HARD scope guardrail forbids modifying `lat.md/`, tests, source, catalogs or config to repair them.

## Overall verdict

**Partially functional.** Technical support: **Partial** (the generic crop life cycle settles real cash/NAV, but canola-specific identity-driven mechanics — specialty oil, 0.65 stand, oilseed test weight, crust/replant, flowering heat, no-legume-credit quality — are incomplete or mis-keyed). Economic viability: **Not verifiable** from source alone.
