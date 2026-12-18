# Stage 2 - Programme terms

**Prompt question (section 3.2).** Are `SPECIALTY_PROGRAMME_TERMS` the real catalog terms the tool uses, not a copied constant, and is a florist programme present in them?

**Verdict: works, with an ownership caveat.** The florist programme is present and every specialty tool reads it through one accessor. But the terms are an engine constant, not catalog data, and a catalog file that looks like it owns them does not.

**Probe commands** (fixed seed `1`):

```
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts N_orientation
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts A_honest
```

**Observed ledger delta:** `N_orientation` is read-only (0c). `A_honest` posts **+40,080c** cash (60 bunches at 650c + 18c premium) and debits 60 bunches of inventory (100 -> 40).

```
N_orientation {... "floristListed":true,"floristUnit":"bunch","floristDeliverySlots":["morning","afternoon"],"floristShortfallCentsPerUnit":15,"floristDocuments":["grade_certificate","variety_record","delivery_slot","cool_holding_log"], ...}
A_honest {"settle":"OK","payableCents":40080,"priceCentsPerUnit":650,"ipPremiumCentsPerBu":18,"shortfallPenaltyCents":0,"cashDeltaCents":40080,"lotQuantityLeft":40, ...}
```

## Source symbols inspected

| Symbol | Where | Live caller chain |
|---|---|---|
| `SPECIALTY_PROGRAMME_TERMS` | `src/farmbench/engine/specialty-contracts.ts:667-1029` | Read by `specialtyProgrammeTerms` (`:1032`), `specialtyProgrammePremiumCentsPerBu` (`:1045`), `specialtyProgrammeUnit` (`:1058`), `specialtyProgrammeDeliverySlots` (`:1069`), `specialtyProgrammeRecurring` (`:1080`), `specialtyShortfallCents` (`:1096`), `specialtyIdentityGates` (`:1190`), `isApprovedSeedSku` (`:580`), `seedSkuGateMet` (`:617`), `specialtyProgrammeAcceptsCrop` (`:1132`). |
| Florist row | `specialty-contracts.ts:996-1028` | `programmeId: FLORIST_PROGRAMME_ID`, `unit: FLOWER_SALE_UNIT`, `premiumCentsPerBu: 18`, `deliveryDay: 160`, `deliverySlots: [morning, afternoon]`, `recurring: true`, `shortfallPenaltyCentsPerUnit: 15`, `allowedCropIds: [cut_flowers, sunflower_flowers]`. |
| `specialtyProgrammeTerms` call sites | `markets-specialty.ts:409` (sign), `:578` (file), `:792` (get terms), `:1015` (settle doc check), `:1864` (settlement echo) | All on the dispatcher path through `specialtyMarketToolEntries` (`registry.ts:84,171`). |
| Premium read at settlement | `markets-specialty.ts:1357` | `specialtyProgrammePremiumCentsPerBu` -> `ipPremiumCentsPerBu` -> `identityPreservedSettlementCents` (`:1375`) -> `ipPayableCents` (`:1403`) -> `postSpecialtySettlement` (`:1741`). |
| Premium read at observation | `src/farmbench/engine/observe-views.ts:1672` | Inside `buildObservation`'s sales slices. |
| Realism catalog stub | `src/farmbench/catalog/data/realism/specialty_contracts.json` | Loaded by `loadRealismCatalogs` (`catalog/realism.ts`). Contains only two generic rules (`specialty_contracts_rule_1`, `..._rule_2`) and `provenance: {source: estimate, confidence: low}`; no tool reads it for programme terms. |
| Direct-channel florist terms | `src/farmbench/catalog/data/markets/markets.json:100-116` | `florist_direct`: 18% premium, morning slot, 2,400 bunches/day, 2 labour minutes/bunch, accepted grades florist_a/b/c. |

## What works

- One table is the authority for the specialty tools; the florist row is present, and its `unit: 'bunch'`, slot list, shortfall rate and crop scope are the values the settlement path actually reads (`specialtyProgrammeUnit` at `markets-specialty.ts:1095,1625`; `specialtyShortfallCents` at `:1394`).
- The premium is live: 18c/bunch is added to the engine price at settlement and the contract's `premiumCentsPerBu` is stamped from the same accessor at signing (`:503`).
- Crop scope is enforced: a florist contract can only take `cut_flowers`/`sunflower_flowers` (`specialtyProgrammeAcceptsCrop`, `:1103`), and a flower lot can only settle under the florist programme (`:1079-1090`).

## What is broken or missing

- **Not catalog terms.** The prompt asks whether these are "the real catalog terms the tool uses". They are not catalog data: they are a TypeScript literal. The catalog's `realism/specialty_contracts.json` is a generic two-rule stub with no programme ids, so a catalog edit cannot change a premium, a slot or a shortfall rate. There is no provisional-register or calibration band for the 18c premium, the 15c shortfall or the day-160 default. See FB-08 (duplicate) and FB-14 (unit naming).
- **The 18c premium is not written in the intent docs.** None of the four named docs (`marketing-channels.md`, `compliance-trade.md`, `catalog-domains.md`, `events-markets.md`) defines a florist programme; `lat.md/flowers.md` describes the direct channel and the demand path instead.
- **A second florist price authority exists in catalog data.** `florist_direct` pays an 18% channel premium on the same bunches (`markets.json:100-116`, `direct-channels.ts`), which is a different number from the programme's 18c/bunch (see stage 8 / FB-10).
- **The terms carry a per-bunch premium in a `...PerBu` field.** `premiumCentsPerBu` and the 500c `MAX_IP_PREMIUM_CENTS_PER_BU` cap are bushel-named on a bunch programme (FB-14).

## How to fix

1. Move the programme rows into catalog JSON (a `markets/programmes.json` table or the existing markets catalog) and load them through the shared Ajv validator; keep `SPECIALTY_PROGRAMME_TERMS` as a derived, frozen view. Register the florist premium, shortfall rate and slot count in the provisional register with an owner and tolerance until a buyer quote exists.
2. Rename the per-unit fields (`premiumCentsPerUnit`, `ipPremiumCentsPerUnit`) and make the cap unit-aware (`MAX_IP_PREMIUM_CENTS_PER_UNIT`), or document explicitly that the cap is a cents-per-canonical-unit cap.
3. Add the florist programme to `lat.md/flowers.md` as the intent owner, so the code table has a doc counterpart.
