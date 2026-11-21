# Ledger and money/units (`assertLedgerBalanced`)

**Verdict: GUARDED structurally, PARTIAL semantically.**

## Intent

`lat.md/finance.md#Ledger` says `postLedgerEntry` rejects unbalanced postings and `assertLedgerBalanced` guards every state check. `lat.md/core-primitives.md#Money and rounding` says money is integer cents with explicit safe-integer and half-even helpers; `#Units` says conversions share one canonical table.

## Reality

- `src/farmbench/engine/ledger.ts:127-181` (`postLedgerEntry`): `validateEntries` (`:373-392`) requires ≥2 entries, known accounts, no repeated account, and positive safe-integer amounts; the debit/credit totals must match (`:145-149`); account totals are wrapped in `assertSafeInteger` (`:166-167`) so overflow throws.
- `:204-234` `assertLedgerBalanced` re-checks global totals and every posting, throwing `ledger does not balance…` or `ledger posting <id> is not balanced`.
- `invariants.ts:692-706` additionally binds ledger cash to `finance.cashCents` and term loans to `finance.termLoans`.
- `core/money.ts:9-30` guards safe integers and overflow; `core/units.ts:13-19` pins the unit vocabulary, `:180-205` guards scaled-integer conversions.
- **Semantic limit:** a *balanced* posting with an arbitrarily large amount is structurally valid. Money caps must be enforced by tool/engine pricing, not by the ledger. The v2 "caller-seeded money" findings are exactly that class and are cited below.

## Probe evidence

`probe-ledger.ts`, seed 1:

```
unbalanced posting: FIRED [TypeError] ledger posting is not balanced: debits 100 != credits 99
negative amount: FIRED [TypeError] ledger entry amount must be a positive safe integer
duplicate account in posting: FIRED [TypeError] ledger posting repeats account: cash
overflow on account totals: NO GUARD FIRED -> {"accounts":[... cash debitsCents=9007199254740991 ...]}   [single posting]
two MAX_SAFE_INTEGER postings (account total overflow): FIRED [RangeError] value must be a safe integer
assertLedgerBalanced on tampered totals: FIRED [TypeError] ledger does not balance: debits 1 != credits 0
caller-seeded balanced 50,000,000c posting (RF-17/CH-12 class): NO GUARD FIRED -> {"balanced":true,"cash":60000000,"semanticBound":"none in ledger"}
moneyFromCents(unsafe): FIRED [RangeError] cents must be a safe integer
addSafeIntegers overflow: FIRED [RangeError] sum must be a safe integer
toScaledInteger overflow: FIRED [RangeError] x rounds outside the safe integer range
units: 1 t -> cwt via short_ton? (tonne converter) 1 short_ton=907.18474kg (20 cwt = 907.185kg)
```

A single `MAX_SAFE_INTEGER` posting is a legal safe integer; overflow is caught on the **second** posting to the same account, which is correct.

Cross-relevance: `agent-readiness-v2/risk-first-insurance-farmer/findings-and-fixes.md#RF-17` describes the uncapped non-crop loss payout; the current `non-crop-insurance.ts:33-55,116-139` now caps recovery at `min(carried, sumInsured)` (`maxRecoveryCents`), so that faucet is closed in this tree. `agent-readiness-v2/coop-hedging-farmer/findings-and-fixes.md#CH-12` describes the caller `fairPriceCents` mint; `advanced-systems.ts:302-390` now derives the fair price from the engine mark, bounds the caller fallback, and reports `ignoredArgs`. `agent-readiness-v2/coop-hedging-farmer/findings-and-fixes.md#CH-4/#CH-5` (futures postings) are fixed via `market-system.ts#futuresSettlementEntries`. These remain the canonical record of where semantic money bounds belong; the ledger guard itself is unchanged and intentionally structural.

## Classification

| Probe | Class |
|---|---|
| unbalanced, negative, duplicate-account, tampered totals, account overflow | guarded |
| safe-integer/units guards | guarded |
| caller-seeded balanced posting | partial (guard is structural; no semantic amount bound — handled at tool layer) |
