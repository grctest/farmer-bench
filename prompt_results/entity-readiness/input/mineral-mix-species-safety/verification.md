# Verification — mineral mixes and species safety

## Fixed evidence setup
- Seed **42**, current ruleset, opening scenario **standard diversified farm**, horizon **365 days**.
- Runtime **not re-probed**.

## Verified (source-verified)
- Distinct `mineral-mix` (200c/kg) and `sheep-mineral` (240c/kg, copper-free) catalog rows (`feed.json:68-99`).
- Purchase posts one expense and creates a unique lot (`input-market.ts:920-932, 1071-1112`).
- Sheep ration forbids `mineral-mix` and copper hazard is refused by default (`livestock-ration.ts:79-84,237-253`; `registry-livestock.ts:706-725`).
- Dose-based `assessCopperPoisoning` with 28-day withdrawal, health penalty, mortality and vet bill (`livestock-nutrition.ts:528-604`; `registry-livestock.ts:726-773`).
- Withdrawal blocks sale through food-safety/zone-observability gates.
- `sheep-mineral` yields a clean assessment and the recommended-product observation.

## Not verified
- Runtime behaviour of a full sheep feeding/poisoning/recovery cycle.
- Economic impact of mineral supplementation.

## Queries used (rg patterns)
- `COPPER_MG_PER_KG_CATTLE_MINERAL|assessCopperPoisoning|COPPER_TOXICITY_WITHDRAWAL_DAYS`
- `allowHazard|applyCopperPoisoning`
- `mineral-mix|sheep-mineral`
- `withdrawal|WITHDRAWAL_ACTIVE`

## Evidence-class summary
- source-verified: MIN-01, MIN-02, MIN-03, NEW-01.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass

Fixed setup for any future runtime probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

### Re-verified (source-verified)
- MIN-01: `COPPER_MG_PER_KG_CATTLE_MINERAL` still reads `FEED_COMPOSITION_CATALOG['mineral-mix']` (`livestock-nutrition.ts:85-86`); the engine table is in `livestock-ration.ts:346-362` (mineral-mix 160 mg/kg, sheep-mineral 0); the catalog rows under `src/farmbench/catalog/data/products/feed.json:68-99` still carry no copper field.
- MIN-02: the non-positive head/kg branch still returns `poisoned: true` with zero withdrawal (`livestock-nutrition.ts:557-568`).
- MIN-03: prices and copper coefficients remain provisional (`feed.json:79-82,95-98`; `livestock-nutrition.ts:72-79`); economic attribution needs a fixed-seed run.
- The prompt note "F-01 `allowHazard:true` books copper toxicity without a withdrawal/vet stamp" is stale: the handler applies `applyCopperPoisoning` (28-day withdrawal, health, deaths) and posts the vet ledger at `registry-livestock.ts:726-773`.

### New
- NEW-01 (Medium): `applyNightlyCopperDose` re-doses daily from persisted state with no ledger posting, while only the handler bills the vet (`livestock-tick.ts:1900-1914`; `livestock-nutrition.ts:909-961`; `registry-livestock.ts:754-773`).

### Not re-verified
- Runtime behaviour of a full sheep feeding/poisoning/recovery cycle (no authorized probe).
- Economic impact of mineral supplementation (needs a fixed-seed season).

### Queries used
- `grep` over `src/farmbench` for: `COPPER_MG_PER_KG_CATTLE_MINERAL`, `assessCopperPoisoning`, `applyCopperPoisoning`, `applyNightlyCopperDose`, `copperDoseStampKey`, `copperDoseStamps`, `FEED_COMPOSITION_CATALOG`, `copperMgPerKg`.
- Direct reads of `livestock-nutrition.ts`, `livestock-ration.ts`, `livestock-tick.ts`, `registry-livestock.ts`, `feed.json`.

### Evidence-class summary (enhancement pass)

| Class | Count |
|---|---|
| source-verified | MIN-01..MIN-03 and NEW-01 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new.
