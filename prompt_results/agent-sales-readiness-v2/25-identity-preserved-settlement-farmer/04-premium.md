# Stage 4 — Premium

Trace `ipPremiumCents` and `identityPreservedSettlementCents`: is the capped premium paid in real cash?

## What works

- `ipPremiumCents(quantityBu, premiumCentsPerBu)` = `round(quantityBu × premiumCentsPerBu)`
  (`src/farmbench/engine/specialty-contracts.ts`, line 241). It has a live caller — it is
  called by `identityPreservedSettlementCents` (line 385), which is called by
  `settle_specialty_contract` (markets-specialty.ts, line 1533).
- `identityPreservedSettlementCents` pays `quantity × commodityPrice + ipPremiumCents(quantity, premium)`
  when `passedSpec` is true and falls back to `quantity × failedLotPriceCents(commodity)`
  when false (lines 370-392).
- The settlement tool clamps the programme premium through
  `Math.min(MAX_IP_PREMIUM_CENTS_PER_BU, specialtyProgrammePremiumCentsPerBu(programmeId))`
  (markets-specialty.ts lines 1512-1516); `MAX_IP_PREMIUM_CENTS_PER_BU = 500`
  (`src/farmbench/engine/market-sale-paths.ts`, line 909).
- The premium is real cash: `postSpecialtySettlement` posts a `cash`/`crop_sales` ledger entry
  and updates `finance.cashCents` (`postSpecialtySettlement`, markets-specialty.ts lines 1932-1953).

Seed-1 dispatcher probe `ETHANOL` (harvested corn, signed `ethanol_processor`, all three
documents filed, 100 bu settled):

```
settle.code  = OK
priceCentsPerUnit     = 386
ipPremiumCentsPerBu   = 25
settlementCents       = 41100     (= 100 × 411)
payableCents          = 41100
cashDelta             = 41100
navCents              = 30524317
```

The premium is visible in the payload (`ipPremiumCentsPerBu`, `ipSettlementCents`) and lands
in cash. The pure probe confirms the arithmetic: 1,000 bu at 500c + 50c premium → 1,000,000c
conforming vs 460,000c failed (40c discount), and 1,000 bu × 50c premium = 50,000c.

Caller price is not authority: a second settlement carrying `priceCentsPerUnit: 99999` and
`contractKind` returned `priceCentsPerUnit: 411` (386 market + 25 premium) and echoed
`ignoredArgs: ["priceCentsPerUnit"]`.

## What is broken or missing

### 1. The cap lives only in the tool, not in the helper (MEDIUM)

`identityPreservedSettlementCents` accepts `ipPremiumCentsPerBu` as given. The pure probe with
`ipPremiumCentsPerBu: 800` returned `1,300,000` for 1,000 bu (500,000 commodity + 800,000 premium)
— no clamp. Only `settle_specialty_contract` applies `Math.min(MAX_IP_PREMIUM_CENTS_PER_BU, ...)`.
Any future/public caller of the helper (it is exported in the public engine barrel,
`src/farmbench/public/engine.ts` line 632) can pay the uncapped value.

### 2. `premium_alfalfa` publishes 800c/bu against a 500c/bu cap (LOW)

`specialtyProgrammePremiumCentsPerBu('premium_alfalfa') = 800` (`specialty-contracts.ts`
line 1003), above `MAX_IP_PREMIUM_CENTS_PER_BU = 500`. The settlement would silently clip it
to 500 — and the programme is unreachable anyway (Stage 3), so its published premium text
("800 per tonne") can never be earned in full.

### 3. The premium is unreachable for the identity-preserved programmes (BLOCKER, cross-ref Stage 3)

Every programme whose gate record needs `approvedSku`/`offType`/`cleanout` fails on a real
harvested lot (Stage 3 probe `IP_CORN`: `IDENTITY_GATES_FAILED`, `settlementCents: 0`). The
only premiums actually payable through the dispatcher are the non-identity programmes
(`ethanol_processor` 25c/bu, `fresh_pumpkin` 1c/lb) whose gates are waived.

## How to fix

- Clamp inside `identityPreservedSettlementCents` (or accept a capped type) so the cap is an
  engine invariant, not a tool-layer convention.
- Bring `premium_alfalfa` (and any other programme above 500c) under the cap or raise
  `MAX_IP_PREMIUM_CENTS_PER_BU` with a published calibration note.
- Fix the seed chain / cleanout derivation (Stage 3) so the identity-preserved premium is
  actually payable.
