# Stage 2 — Contract and tools

Is `specialtyMarketToolEntries` fully exposed through the dispatcher (sign, document, sample, settle)?

## What works

All six entries are registered in `src/farmbench/tools/registry.ts` (import line 85, spread line 172)
and are reachable through `availableToolsForState` for Morning/Afternoon/Evening
(`run/probe-identity-preserved.ts OBSERVE` and the phase check):

| Tool | Declared phase | Observed reachable |
|---|---|---|
| `sign_specialty_contract` | M/A/E | yes |
| `file_specialty_document` | M/A/E | yes |
| `sample_lot` | M/A/E | yes |
| `record_isolation` | M/A/E | yes |
| `get_specialty_terms` | `*` | yes (all phases, incl. night) |
| `settle_specialty_contract` | M/A/E | yes |

Each tool mutates persisted state — sampled identity (`lots[].specialtyIdentity` /
`fields[].specialtyIdentity`), contract documents (`extendedSystems.signedSpecialtyContracts`),
isolation distance, and a real ledger cash posting on settlement — not a notice.

Contract-time enforcement observed:

- `file_specialty_document` refuses an unlisted document with `VALIDATION_ERROR` and an
  unlisted contract with `UNKNOWN_CONTRACT` (markets-specialty.ts lines 567-631).
- `settle_specialty_contract` refuses a contract with an unfiled required document:
  `MISSING_DOCUMENT` with `{missing:["delivery_slot","moisture_record","test_weight_record"], enablingTool:'file_specialty_document'}`
  (`/tmp` probe `contract-gate.ts`, reproduced below).
- A contract whose `deliveryDay` has not arrived refuses with `DELIVERY_WINDOW_NOT_OPEN`
  (`{deliveryDay:100,currentDay:1,enablingTool:'end_day'}`).
- A second settlement of the same lot against the same contract returns `ALREADY_SETTLED`
  (observed in `ETHANOL` arm).

## What is broken or missing

### 1. A signed contract is optional to earn the premium (HIGH)

`settle_specialty_contract` reads `contractId` optionally (markets-specialty.ts lines 1054-1065).
When omitted, the handler still resolves a `programmeId` from the lot/field identity or the
caller's `contractKind`, runs `specialtyIdentityGates`, and pays
`identityPreservedSettlementCents` — i.e. the same premium the contract advertises.
Seed-1 dispatcher probe `NOCONTRACT`: sample a harvested corn lot with
`contractKind: 'ethanol_processor'`, then settle with **no contractId** →
`code: OK, cashDelta: 41100, contracts: null`.

This contradicts the programme traps published by `get_specialty_terms`
("An unsigned or cancelled contract never pays the premium even if the lot carries a
caller programme label", `specialty-contracts.ts` lines 820/975/1085) and makes the signed
contract, its required documents and its delivery window decorative for the premium path.

### 2. `deliveryDay` is a caller-chosen knob and the sign response echoes the wrong day (MEDIUM)

`sign_specialty_contract` accepts any `deliveryDay` in 1..365 and lets it override the
programme's published day (markets-specialty.ts lines 424-437). An agent can sign with
`deliveryDay: 1` and settle immediately. Worse, the response spreads `...terms` after the
contract fields, so it reports the programme default rather than the committed day:

```
SIGN FRESH PUMPKIN day200: OK SPEC-0-1-fresh_pumpkin-2 reported 240 persisted {"deliveryDay":200,...}
```

(`contract-gate.ts`). The persisted value is 200; the wire answer tells the agent 240.

### 3. The contract's own premium and commitment are ignored at settlement (MEDIUM)

- `SignedSpecialtyContract.premiumCentsPerBu` is stored at signing but `settle_specialty_contract`
  derives the premium from `specialtyProgrammePremiumCentsPerBu(programmeId)`
  (markets-specialty.ts lines 1512-1516), never from the contract.
- `committedQuantity` has no effect outside the recurring florist programme:
  `specialtyShortfallCents` only reads `shortfallPenaltyCentsPerUnit`, which is defined
  only for `florist_recurring` (`specialty-contracts.ts` lines 1036, 1125-1137). For
  `ip_corn`/`ethanol_processor` the `{ shortfallQuantity: 0, shortfallPenaltyCents: 0 }`
  fields are always zero.
- `settle_specialty_contract` never touches buyer standing (`markets-specialty.ts`
  contains no `buyerStanding` call), so the published trap
  "Missed windows ... cost counterparty standing" is not implemented.

### 4. `settle_specialty_contract` accepts `contractKind` as a programme selector (LOW)

A caller can name `contractKind: 'ip_corn'` on the settle call and the handler will
select the programme and the premium from that string (gates still computed from state).
The programme should come from the persisted lot/field identity or the signed contract,
not from the settlement call.

## How to fix

- Require a signed contract for any premium settlement in `settle_specialty_contract`
  (for example: when `usesPersistedGates && contract === undefined`, return
  `SPECIALTY_PROGRAMME_REQUIRED` with `enablingTool: 'sign_specialty_contract'`).
- Price from `contract.premiumCentsPerBu` after clamping to
  `MAX_IP_PREMIUM_CENTS_PER_BU`, and enforce `deliveryDay` whether or not `contractId`
  was passed.
- Do not let the sign response overwrite the persisted contract day: return
  `{...terms, contractId, deliveryDay}`.
- Validate a caller `deliveryDay` against the programme's published window (or drop the
  override entirely), and add a buyer-standing delta on late/missed deliveries.
