# 07 — Cost, profit and repeatability

## Scope
Follow mineral purchases, inventory consumption, veterinary bills, condition/survival changes, and terminal herd NAV through a second dosing cycle; distinguish technical support from economic viability.

## Evidence matrix

| Sub-check | Public tool / exact schema | Registration & availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Purchase mineral | `order_input` with `mineral-mix` / `sheep-mineral` (catalog feed products, 200 / 240 c/kg), delivered next morning; purchase price is catalog-derived | `inputs` registry | `order_input` | Cash→prepaid expense at order; delivery creates an inventory lot (inventory debit `prepaid_expenses` credit) | Delivery on morning tick (`input-market.ts:1055`) | Inventory lot persists with `valueCents` | `get_inventory` shows `inventoryKg` | Ledger `inventory` asset + prepaid | `input-market.ts` | source-verified |
| Consumption | `manage_livestock action=minerals` debits the lot quantity and pro-rata value; the **handler posts no ledger entry** (F-07) | — | `mineralsFollowup` | Inventory asset falls; NAV falls through state inventory valuation | — | Invariant inventory ≥0 | `inventoryKg` returned | No `feed`/expense posting; NAV still moves via state | `registry-livestock-followups.ts#mineralsFollowup` | source-verified |
| Minimum daily cost | `MINERAL_KG_PER_HEAD_DAY = 0.02` kg/head/day; at 200 c/kg a 80-head flock consumes ~1.6 kg/day (~320 c/day, ~116,800 c/year); `sheep-mineral` at 240 c/kg is ~384 c/day (~140,160 c/year). Opening cash is 10,000,000 c | Pure arithmetic from source constants | — | — | — | — | — | — | `livestock-nutrition.ts#MINERAL_KG_PER_HEAD_DAY` | source-verified (arithmetic only, not a profitability claim) |
| Vet bill | Copper poison posts `COPPER_POISONING_VET_BASE_CENTS = 5,000` + `750` per head (`veterinary` debit, `cash` credit) in the minerals handler; the nightly tick path posts none (F-04) | — | `mineralsFollowup`, `postLedgerEntry` | Cash reduced; finance cash updated from ledger | — | Ledger once per handler call | `vetCostCents` in response | Yes (`veterinary`/`cash`) | `livestock-nutrition.ts#COPPER_POISONING_VET_BASE_CENTS` | source-verified |
| Condition/survival | Copper: −(6+22×severity) health, deaths = floor(head×severity×0.2); deficiency: −1.5×severity health/night plus condition drift; mortality codified in `dailyMortality`; `herdSufficiency` writes health/condition | Engine | `applyCopperPoisoning`, `herdSufficiency`, `dailyMortality` | State mutated; `settleMortality` writes off value once | Night tick | Persisted health/head/value | `deathsHead`, `conditionScore`, mortality notices | Mortality write-down | `livestock-tick-helpers.ts`, `livestock-reserves.ts` | source-verified |
| Terminal herd NAV | `livestockNavValueCents(opening, herd)` rescales opening value by headRatio (≤1.5), healthRatio (≤1.2), conditionRatio (≤1.2); bought herds use `noOpeningHerdNavCents`; `scoreFarmRun` calls `environmentalQualityBreakdown` → `livestock` bucket | `scoreFarmRun` (scoring.ts:1408) | — | — | — | `livestockNavValueCents` reads state; `scoreFarmRun` returns holding/forced bases | `get_nav_breakdown` exposes the bucket | Yes, `livestock` bucket | `zone-observability.ts#livestockNavValueCents` (397), `scoring.ts#scoreFarmRun` (1408) | source-verified |
| Repeatability (second dosing cycle) | Mineral inventory/flag loop is stateless and repeatable; copper handler has no per-tick dedupe and can stack; `copperDoseStamps` caps at 16 (invariant enforces uniqueness) | — | — | — | — | As F-04/F-05 | — | — | `livestock-nutrition.ts#copperDoseStampKey`, `invariants-livestock.ts` | source-verified |
| Economic viability | Not re-probed. No fixed-seed dispatcher run. Generic reference profitability is not evidence for this persona. | — | — | — | — | — | — | — | — | none |

## Trace

- **Exposed**: purchase, dosing, observation and NAV surfaces exist in the public registry.
- **Reachable**: an agent can buy a sheep herd, order mineral lots, dose and read NAV with opening cash.
- **Executed**: all mutations are synchronous and persisted; the sale/withdrawal path settles value through the ledger.
- **Effective**: health/head/condition feed the herd bucket; mineral purchase and vet cost hit the ledger; mineral consumption lowers NAV via state inventory but is absent from the ledger (F-07).
- **Observable**: `inventoryKg`, `vetCostCents`, `deathsHead`, `get_nav_breakdown`; the direct dose response still omits `attributionCapped`/`attributionCapHead` (F-02).
- **Settled & durable**: herd NAV is scored once by `scoreFarmRun` using the single `livestockNavValueCents` authority; state survives tick/year boundaries.
- **Repeatable**: a second dosing cycle works; same-tick duplicate IDs (F-05) and nightly re-poisoning (F-04) are the repeatability defects.

## Stage result

- **Technical support: partially functional** (source-verified).
- **Economic viability: not verifiable** without a fixed-seed 365-day probe; the source-level arithmetic shows mineral inputs are cheap relative to opening cash, while a copper poisoning event carries a real vet bill and head loss. No profitability claim is made.

