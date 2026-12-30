# 03 — Fee bands

**Question:** are `CONTRACT_FEE_BANDS` actually charged to cash rather than quoted only?

## Verdict

**Yes — the bands are consumed by the live fee helpers, and every band I could reach is posted to cash.**

## Source evidence

`CONTRACT_FEE_BANDS` is defined at `src/farmbench/engine/calibrated-finance.ts:41`:

| Band | min–max (c/bu) | Midpoint/helper | Live consumer |
|---|---|---|---|
| `htaLock` | 2–4 | `htaLockFeeCentsPerBu()` (calibrated-finance.ts:63) | `marketing-contracts.ts:912` (HTA lock fee at pricing) |
| `htaRoll` | 3–5 | `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` = 4 (`marketing-contracts.ts:4`, `calibrated-finance.ts:71`) | `contractRollOutcome` (`marketing-contracts.ts:1637`) → `roll_forward_contract` ledger posting (`advanced-systems.ts:1556`) |
| `htaShortfallCancellation` | 10–15 | `htaShortfallCancellationFeeCentsPerBu()` = 12.5 (`calibrated-finance.ts:79`) | `contractCancelOutcome` (`marketing-contracts.ts:1703`) and `forceMajeureReconciliationCents` (`marketing-contracts.ts:114`) → cancel (`advanced-systems.ts:1927`) and `settleDueForwardContracts` (`marketing-contracts.ts:1191`) |
| `basisLock` | 0–2 | `basisLockFeeCentsPerBu()` = 1 | `marketing-contracts.ts:757` |
| `minimumPricePremium` | 15–30 | `minimumPricePremiumCentsPerBu()` = 22.5 | `marketing-contracts.ts:667` |
| `minimumPriceService` | 4 | `minimumPriceServiceFeeCentsPerBu()` = 4 | `marketing-contracts.ts:667` |

The band menu surfaced by `get_contract_terms` is built from the same helpers (`contractFeeBandMenu`, `marketing-contracts.ts:56`), so the quoted number and the charged number cannot drift (`runtime-probed`, `### 2a`: 4 and 12.5).

## Runtime evidence (seed 1)

- **Roll fee charged:** `roll_forward_contract` returned `feeCents: 400`, `publishedFeeCentsPerUnit: 4`, and the ledger cash balance fell by exactly 400 (`### 3b`).
- **Cancel fee charged:** `cancel_forward_contract` returned `feeCents: 1250`, `publishedFeeCents: 1250`, and cash fell by 1250 (`### 4`).
- **Relief reconciliation charged:** the relieved contract reached delivery and `reconciliationCents: 1250` was posted to cash (ledger memo `Force-majeure reconciliation: FWD-0-120-0003`, onceKey `FORCE-MAJEURE-RECON:FWD-0-120-0003`) (`### 6`).
- **Out-of-band override ignored:** a caller `cancelFeeCents: 10` was classified `ignoredFeeOverride: true` and the published 1250 was still charged (`### 4b`).

## What is broken or missing for an AI agent

1. **In-band fee overrides let the caller choose the cheapest rate in the band.** `roll_forward_contract` accepts `feeCentsPerUnit` and passes it into `contractRollOutcome` when in `[3, 5]` (`marketing-contracts.ts:1642-1653`). The probe charged **3 c/bu instead of the published 4 c/bu midpoint** (`feeCents: 300`, `publishedFeeCentsPerUnit: 4`, cash `-300`) (`runtime-probed`, `### 3c`). The same gate exists on cancel via `cancelFeeCents` (in band `[10×qty, 15×qty]`).
2. **The override unit is inconsistent.** Roll takes a per-bushel rate (`feeCentsPerUnit`); cancel takes a total (`cancelFeeCents`, compared against `band × quantity`). The cancel tool's generated schema exposes `cancelFeeCents` without units, so a caller passing a per-bushel value is silently ignored (`### 4b`).
3. **Fee bands are not exposed on the signing quote read.** The bands appear on `get_contract_terms` and `get_negotiation_status`, but the offer read (`get_market_offers`) carries only the plain forward quote. An agent that signs before calling `get_contract_terms` does not see the band it is about to be charged.

## How to fix

- **Prefer the published midpoint.** Remove the caller fee-override arguments from `roll_forward_contract` and `cancel_forward_contract` (or ignore them regardless of band) so the published band midpoint always applies; if overrides are retained, document the unit and the band in the tool `description`.
- **Expose the fee bands on the offer read.** Add `feeBands: contractFeeBandMenu()` to `get_market_offers` (same authority as `get_contract_terms`) so the charge is visible before signing.
- **Add a regression test** that an in-band caller fee override is either honoured with documentation or ignored; the current behaviour (silently accepting the band minimum) is untested.

## Evidence classes

- `runtime-probed`: `### 3b`, `### 3c`, `### 4`, `### 4b`, `### 6`.
- `source-verified`: `calibrated-finance.ts:41/63/71/79`, `marketing-contracts.ts:4/56/114/667/757/912/1637/1642/1703/1191`, `advanced-systems.ts:1556/1927`.
- `documented`: `lat.md/marketing-channels.md` ("Calibrated Plan 29 fee bands ... live in `CONTRACT_FEE_BANDS`") and `lat.md/compliance-trade.md`.
