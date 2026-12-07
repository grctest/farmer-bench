# Stages 3–4: identity gates and premium

## Stage 3 — Identity gates

**Verdict: functional with one waived gate.** `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:1200-1267`) computes each gate and `allMet` as `Object.values(gates).every(Boolean)` (`:1266`).

| Gate | Rule | Source | Class |
|---|---|---|---|
| `approvedSku` | programme has no approved SKUs, or persisted SKU is approved; `corn_early` needs an in-tolerance sample | `:1222-1227`, `:596-613`, `:1216-1221` | source-verified |
| `isolation` | only if programme lists `isolation_record`; needs persisted distance and required ≥ 50 m | `:1228-1237`, `:306` | source-verified |
| `cleanout` | `cleanoutEvidenceStatus` must be `met`; an unevidenced 0/0 log is `no_evidence` | `:1238-1242`, `:270-290` | source-verified |
| `offType` | only if `off_type_sample`; needs persisted off-type ≤ 2% | `:1243-1245`, `:316` | source-verified |
| `refuge` | only when `refuge_record` doc **or** refuge fields present | `:1246-1254`, `:413` | source-verified |
| `audit` | no approved SKUs, or `stewardshipAuditPassed === true` | `:1255-1256` | source-verified |

Evidence is derived, not caller-supplied, by `deriveIdentityRecord` (`markets-specialty.ts:258-364`): isolation from persisted lot/field identity, cleanout from cleaned machines and prepped bins, off-type from seed purity, refuge from seed-lot identity. A failed gate at settlement returns `IDENTITY_GATES_FAILED` with `settlementCents: 0` (`markets-specialty.ts:1163-1233`), except the `canola_oil` + `diversion:'feed'` outlet (`:1169-1218`).

**Caveat:** no `SPECIALTY_PROGRAMME_TERMS` row lists `refuge_record` (`specialty-contracts.ts:684-1039`), so the refuge gate is waived unless the seed lot itself carries `refugeAcres`/`refugeTotalAcres`. The 20% refuge rule therefore does not by default gate an IP settlement.

## Stage 4 — Premium and cap

**Verdict: functional.** 

- `ipPremiumCents(quantityBu, premiumCentsPerBu) = round(qty × premium)` (`specialty-contracts.ts:232-243`), called from `identityPreservedSettlementCents` (`:376`) on the `passedSpec` branch (`:373-378`).
- `ipPremiumCentsPerBu` at settlement is `min(MAX_IP_PREMIUM_CENTS_PER_BU, programmePremium)` (divided by lb/bu for oilseed weight lots) (`markets-specialty.ts:1352-1357`). `MAX_IP_PREMIUM_CENTS_PER_BU = 500` (`market-sale-paths.ts:715`).
- `passedSpec = usesPersistedGates && gates?.allMet === true` (`:1234`). `usesPersistedGates` requires a signed contract, persisted lot identity or field identity, and a resolved programme (`:1154-1158`).
- Cash is posted by `postSpecialtySettlement` to `cash`/`crop_sales` (`:1782-1804`), with the certification premium applied through `resolveCertificationSale` (`:1755-1774`).

Note: the 500 c/bu cap silently truncates programmes whose published premium is higher (e.g. `premium_alfalfa` 800, `canola_oil` 120 is under cap, `sunflower_oil` 120). This is intended cap behaviour but means the published premium is not always the paid premium.
