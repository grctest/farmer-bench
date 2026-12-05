# 49.6 Hazards — partially functional

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Gate verdict |
|---|---|---|---|---|---|---|---|---|---|
| `feed moldRisk` + assay | feed action | `feedLivestock` assay/caller max (`:666-688`), `assessFeedHazard` | health penalty, value factor, dairy product dump on mycotoxin (`:914-922`) | `feedHazardHealthFactor` in tick (`tick:1417`) | `healthPct`, reserves value | `FEED_HAZARD_REFUSED` pre-mutation for moldy-assay/copper unless `allowHazard` (`:689-708`) | copper vet posting (`:737-756`) | `livestock-ration.ts:391-451`; `livestock-health.ts:256`; `livestock-depth.ts:91` `feedHazardTrigger` | Effective ~ |
| `minerals` / `set_mineral_deficiencies` | followups layer | minerals handler | lot debit, `supplementMinerals`, one oldest flag cleared by `mineralBalancingDose`, copper assess/apply | tick copper re-assess (`tick:1406`) | deficiencyFlags, `copperDoseStamps`, diagnostic record, withdrawal via treatment seam | `copper:` diagnostic basis | vet cash posting | `registry-livestock-followups.ts:672-722`; `livestock-nutrition.ts:98,209,285,528,758` | Executed ✓ (RF-06 resolved: dose helper has live callers) |

Sale-gate parity (source-verified): `livestockSaleGate` (`engine/livestock-sale-gate.ts:405`) called at live `sell` (`registry-livestock.ts:2510`), `sellLivestockProduct` (`sales.ts:372,1286`), auction + processor_delivery (`depth.ts:277,504`), cull (`animal-care.ts:1197`), processor outlet (`markets.ts:1248`). Caller price/grade/transport args are echoed `ignoredArgs` on sale paths read (stage 50 detail cross-referenced). Rejections return gate state before cash/head removal in handlers read.

Defects:
- **Hazard catalog breadth (RF49-06, Low; prompt RF-03 historical):** `feedHazardFromCatalog` (`ration.ts:367-381`) reads `FEED_COMPOSITION_CATALOG` (`:346-365`) which contains only `mineral-mix` (hazard) and `sheep-mineral` (clean) profiles. Generic contaminated/moldy *products* are caught only via lot assay (`feedSafetyAssay`) or caller `moldRisk` — a moldy purchased lot without assay metadata and without caller flag feeds clean (cross-use/abrupt legs aside).
- Minerals `quantityKg` check is finite/positive/≤lot (`followups:647-657`), **not safe-integer**, unlike feed (`RF49-07, Low` integer drift).
- Copper in feed requires `allowHazard=true` opt-in then poisons with vet posting + 28-day withdrawal (`COPPER_TOXICITY_WITHDRAWAL_DAYS=28`, `nutrition.ts:98,595`); refusal path is non-destructive ✓.

Gate: Exposed ✓, Reachable ✓, Executed ✓, Effective ~ (catalog narrow), Observable ✓ specific codes, Settled ✓ gate-before-cash, Repeatable ✓.
