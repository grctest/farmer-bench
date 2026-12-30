# Caller grade labels

## Scope (prompt check 2)

A caller-supplied grade or price must be ignored or echoed in `ignoredArgs`;
settlement must derive grade from persisted state.

## Design intent (docs)

- `lat.md/flowers.md#Markets and settlement` — caller-supplied prices and
  grades are ignored; the accepted grade, lot unit and price unit must agree
  before cash moves, and a caller label cannot regrade a cull bunch into a
  premium bunch.
- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` —
  the tool layer, not the helpers, posts resulting cash; caller labels cannot
  clear a persisted refusal or identity failure.

## Source path

- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
  derives `gradeInput` from the persisted lot grade (flower lots use
  `persistedFlowerSaleGrade`), calls
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 645),
  and appends `grade`, `priceCentsPerUnit`, `passedSpec`, `ipPremiumCentsPerBu`,
  `cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct`,
  `isolationDistanceM`, `variety` and `varietyApproved` to `ignoredArgs` when
  supplied.
- `src/farmbench/tools/registry/market-channels.ts` echoes caller `grade`,
  `priceCentsPerUnit` and `gradeId` through `ignoredArgs` (its lines 983–991)
  and reads grade from `gradeOf(lot)` at line 700.
- `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade`
  (line 233) only appends `_downgraded` when the caller passes
  `contaminated:true`; it can only downgrade, never upgrade, and it is not
  driven by state.

## Runtime probe (fixed seed, no model provider)

`settle_specialty_contract` on a corn lot with persisted `grade:'sample'` and a
signed `ip_corn` contract, passing `grade:'US No. 1'` and
`priceCentsPerUnit:9999`:

```
B2 settle with caller grade/price {"code":"OK","data":{
  "settlementCents":39100,"lotId":"L-CORN-GRADE",
  "ignoredArgs":["priceCentsPerUnit","grade"],
  "grade":"sample","priceCentsPerUnit":391,
  "ipPremiumCentsPerBu":0,"ipSettlementCents":35100,
  "settlementUnit":"bu","cleanoutMet":false,"offTypeMet":false,
  "payableCents":39100}}
```

- The caller `grade` and `priceCentsPerUnit` are echoed in `ignoredArgs` and
  were not applied.
- The settled grade is the persisted `"sample"`; the per-unit price is the
  engine-derived `391`, not `9999`.
- No IP premium was paid (`ipPremiumCentsPerBu:0`) because the lot had no
  persisted identity gates.
- Observation (Low): the diagnostic `ipSettlementCents` field reports `35100`
  (the failed-lot price) while `settlementCents` is `39100`. When
  `usesPersistedGates` is false the premium helper is not the settlement
  authority; the field is informational but can read as a second quote.

## Assessment

- **Pass.** Caller grade and price are ignored and echoed; settlement derives
  grade and price from state; no caller label produced a premium.
- The gate is defensive, not a laundering path: `contaminationDowngrade` is
  caller-triggerable only to the downside and no caller key upgrades a grade.

## Evidence classes

- `runtime-probed` — B2 (fixed seed 1)
- `source-verified` — source paths and line references above

