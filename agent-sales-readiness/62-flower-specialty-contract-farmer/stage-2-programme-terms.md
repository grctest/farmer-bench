# Stage 2 — Programme terms

`SPECIALTY_PROGRAMME_TERMS` must be the real catalog terms the tool uses, with a florist programme present. Today it is authoritative for ten grain/oilseed/produce programmes and no florist one.

## What works

- `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:610-810`) is a single readonly array with `programmeId`, `name`, `documents`, `approvedSkuIds`, `premiumCentsPerBu`, `deliveryDay`, `premiumText`, `obligations` and `traps`. It is read live by `specialtyProgrammeTerms` (`:907-917`), `specialtyProgrammePremiumCentsPerBu` (`:920-930`), `specialtyIdentityGates` (`:975`) and the sign/settle tools (`markets-specialty.ts:413,555,769,984,1659`).
- Terms are per-programme, not copied constants: each programme's document list decides which identity gates apply (`specialty-contracts.ts:981-1015`), and the premium is capped by `MAX_IP_PREMIUM_CENTS_PER_BU` at settlement (`markets-specialty.ts:1225-1230`).
- `sunflower_oil` (`:757-780`) is the nearest oilseed programme and explicitly settles pounds-denominated lots on the catalog 30 lb/bu basis — the closest structural analogue to a flower programme.
- `fresh_pumpkin` (`:797`) demonstrates a per-lot-unit premium (1¢/lb) rather than a bushel premium, which a bunch-denominated florist programme would need.

## What is broken or missing for an AI agent

- **No florist programme row.** Entries cover corn/soybean/barley/oats/sorghum/sunflower oil/ethanol/pumpkin and others; no recurring florist programme with variety identity, delivery slots or a bunch premium exists.
- `specialtyProgrammeTerms` throws instead of returning a typed not-found result (`specialty-contracts.ts:913-915`), so an agent probing `florist_*` receives an exception rather than a named rejection.
- No catalog record for programme terms: the table is a code literal with provisional comments (`:754-756`, `:805-808`) but no `catalog/data/realism/specialty_contracts.json` row for a florist programme.
- IP premium settlement divides by `oilseedLbPerBushel` for lb lots (`markets-specialty.ts:1219-1230`); a bunch-denominated programme has no analogous conversion.

## How to fix

1. Add a `florist_recurring` programme to `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:610`) with approved variety ids, a required document set, a per-bunch premium and a delivery-day/slot rule; register provisional values in `catalog/data/realism/specialty_contracts.json`.
2. Change `specialtyProgrammeTerms` (`:907-917`) to return a typed `UNKNOWN_PROGRAMME` result rather than throwing.
3. Add a bunch-unit premium conversion beside `oilseedLbPerBushel` in `markets-specialty.ts:1219-1230`.

## Evidence

- `src/farmbench/engine/specialty-contracts.ts:610-810,907-930`; `tools/registry/markets-specialty.ts:413,555,769,984,1219-1230,1659`; `catalog/data/realism/specialty_contracts.json`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sign_specialty_contract', { programmeId: 'florist_recurring', quantity: 10 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-predicted: throw/`UNKNOWN_PROGRAMME` at `markets-specialty.ts:413` before any contract row or ledger write. [[lat.md/marketing-channels#Specialty contracts]]
