# Findings and fixes — flower-specialty-contract farmer

Re-derived from current source. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed probe explicitly marked unobserved (`bun` absent). Severities: Critical / High / Medium / Low / Info.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No recurring florist programme in `SPECIALTY_PROGRAMME_TERMS`; signing/terms throw. | 1, 2, 7, 8 |
| F-02 | **Critical** | No flower variety field or approved-variety gate; identity cannot lock a cultivar. | 1, 3, 6 |
| F-03 | High | `settle_specialty_contract` accepts a caller-supplied within-band `discountCents`. | 5, 7, 8 |
| F-04 | High | Sample metadata is synthesized from the settle clock instead of the filed `sample_lot` record. | 3, 6, 7 |
| F-05 | High | Failed flower lot has no priced diversion outlet; canola-only branch. | 6 |
| F-06 | Medium | `specialtyProgrammeTerms` throws instead of returning a typed `UNKNOWN_PROGRAMME`. | 1, 2 |
| F-07 | Medium | Programme delivery day is a single literal, not a recurring slot cadence; no florist buyer id. | 4 |
| F-08 | Medium | No flower-specific IP premium conversion or contract fallback factor. | 2, 5 |
| F-09 | Info | Runtime probe unavailable (`bun` absent); no result fabricated. | 1–8 |
| F-10 | Medium | Root README profit prose drifts from the committed artifact. | 8 |
| F-11 | Low | No `get_specialty_contracts` read tool with slot/document status. | 7 |

## F-01 — Critical — no florist programme

- **Evidence:** `SPECIALTY_PROGRAMME_TERMS` (`engine/specialty-contracts.ts:610-810`) covers grain, oilseed and produce programmes (nearest analogues `sunflower_oil` at `:757-780`, `fresh_pumpkin` at `:797`) but no florist programme. `specialtyProgrammeTerms` throws at `:913-915`; live callers include `sign_specialty_contract` (`tools/registry/markets-specialty.ts:413`), `file_specialty_document` (`:555`), `get_specialty_terms` (`:769`) and `settle_specialty_contract` (`:984`). Keyword sweep finds no `florist|bunch|bouquet` string in source or catalog.
- **Effect:** no contract can be signed, filed, sampled or settled; programme premium, slots and documents are unreachable.
- **Fix:** add a `florist_recurring` row to `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:610`) with documents, variety ids, a per-bunch premium and recurring delivery slots, registered in `catalog/data/realism/specialty_contracts.json`. **Nearest owner:** this table. [[lat.md/marketing-channels#Specialty contracts]]

## F-02 — Critical — no variety identity field

- **Evidence:** `SpecialtyIdentityRecord` (`specialty-contracts.ts:936-952`) has `approvedSkuId`, isolation, cleanout, off-type, refuge and audit fields but no `varietyId`. `specialtyIdentityGates` validates `approvedSkuId` against `seedSkuGateMet` (`:983-986`) and has no flower-variety branch. `deriveIdentityRecord` (`markets-specialty.ts:269-364`) derives seed SKU, not cultivar.
- **Effect:** a wrong-variety flower delivery cannot be distinguished from a conforming one, so the persona's central gate cannot fire.
- **Fix:** add `varietyId` to the record (`:936-952`), `approvedVarietyIds` to programme terms (`:610`), and validate in `specialtyIdentityGates` (`:971-1026`). [[lat.md/compliance-trade#Specialty contracts and identity preservation]]

## F-03 — High — caller-controlled discount

- **Evidence:** `settle_specialty_contract` reads `discountCents` from caller input and applies `clampSpecialtyDiscountCents` (`markets-specialty.ts:1206-1213`); only an out-of-band value is echoed to `ignoredArgs` (`:1212-1213`). `contractSettlementCents` then reduces cash by that amount (`:1214-1218`).
- **Effect:** a caller can lower the payable amount within a bound, contradicting "settle from filed terms while caller marks are ignored".
- **Fix:** derive the discount from persisted grade/spec failure and report every caller discount alias as ignored. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## F-04 — High — synthetic sample metadata

- **Evidence:** `deriveIdentityRecord` sets `sampleId: SAMPLE-<year>-<day>-<lot.id>`, `sampledYearIndex` and `sampledDay` from the current clock (`markets-specialty.ts:360-362`), while `sample_lot` (`:598`) persists separate evidence. At settle, `deriveIdentityRecord` is called again (`:1048-1051`), regenerating the stamp.
- **Effect:** the identity gate cannot prove a delivery-time sample; a caller who triggers settlement at any time appears to have a fresh sample.
- **Fix:** read sample metadata from the persisted `sample_lot` record and fail closed when absent. [[lat.md/compliance-trade#Specialty contracts and identity preservation]]

## F-05 — High — no failed-lot diversion for flowers

- **Evidence:** the identity-failed diversion branch is gated on `input['diversion'] === 'feed' && programmeId === 'canola_oil' && marketCrop(lot.productId) === 'canola'` (`markets-specialty.ts:1071-1075`); otherwise the gates fail closed and the lot keeps its id (`:1069-1071`). `failedLotPriceCents` (`specialty-contracts.ts:297-299`) exists but is not wired for flowers.
- **Effect:** a failed florist lot has no priced outlet, so the agent cannot recover value without a mint.
- **Fix:** generalize diversion to any programme with a published failed-lot price and a flower-cull product. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-06 — Medium — typed not-found missing

- **Evidence:** `specialtyProgrammeTerms` throws `RangeError('unknown specialty programme: ...')` (`specialty-contracts.ts:913-915`) rather than returning a typed result with an enabling tool.
- **Effect:** an agent probing programme ids receives an exception instead of a named rejection.
- **Fix:** return `UNKNOWN_PROGRAMME` with `enablingTool: 'get_specialty_terms'`.

## F-07 — Medium — slot cadence and buyer id

- **Evidence:** programme `deliveryDay` is a single day literal (`specialty-contracts.ts:622` etc.); `ContractDeliverySlot` is morning/afternoon/evening (`markets.ts:127`); `getBuyerStanding` resolves buyer ids from reputation and channel standing (`buyer-standing.ts:80-125`) but no florist buyer id exists in `markets.json:4-115`.
- **Effect:** a "recurring" florist contract has no cadence and no named standing counterparty.
- **Fix:** add recurring slot metadata to the programme and a florist buyer id to the channel catalog.

## F-08 — Medium — unit and fallback conversion

- **Evidence:** IP premium per bushel is divided by `oilseedLbPerBushel` for lb lots (`markets-specialty.ts:1219-1230`); `contractFallbackPriceCents` uses a single `CONTRACT_FALLBACK_FACTOR` (`market-sale-paths.ts:20-22`). No bunch-unit conversion exists (`core/units.ts:13-19`).
- **Effect:** a bunch-denominated florist premium has no conversion authority and would be mispriced if added naively.
- **Fix:** add a bunch-unit premium path and a flower-specific fallback factor with provisional provenance. [[lat.md/core-primitives#Units]]

## F-09 — Info — runtime probe unavailable

- **Evidence:** `command -v bun` empty; `package.json` pins `bun@1.3.14`; `bun run farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) not executed. No result fabricated.
- **Effect:** source/artifact verification only.
- **Fix:** re-run seeds 1 and 3 on a Bun host and attach contract cash/standing deltas.

## F-10 — Medium — profit prose drift

- **Evidence:** `README.md:3` and `lat.md/validity-evidence.md:11` quote −2,103,118 / −2,968,792 / +431,722¢; `docs/reference/scripted-year-baseline.json#attempts` records −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`.
- **Effect:** published baseline cannot be trusted.
- **Fix:** regenerate prose from the artifact. [[lat.md/validity-evidence#Baselines]]

## F-11 — Low — missing contract status read

- **Evidence:** the specialty registry (`markets-specialty.ts:368-784`) exposes no `get_specialty_contracts` tool; contract rows appear only through `get_market_offers` (`observe.ts:1550`).
- **Effect:** an agent cannot directly read slot due dates and filed-document status.
- **Fix:** add a read tool returning signed contracts, slots, documents and identity gates. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]

## Recommended fix order

1. F-01 + F-02 — florist programme and variety identity (unblocks all stages).
2. F-03 — derive discount from evidence, not caller input.
3. F-04 — persist and read sample metadata.
4. F-05 — generalise failed-lot diversion.
5. F-06 — typed not-found result.
6. F-07 — recurring slot cadence and florist buyer.
7. F-08 — bunch conversion and fallback factor.
8. F-11 — contract status read tool; F-10 — refresh profit prose; F-09 — re-run probes on Bun.
