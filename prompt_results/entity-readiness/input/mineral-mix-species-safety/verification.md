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
- source-verified: MIN-01, MIN-02, MIN-03.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied on.
