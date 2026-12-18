# Stage 3 — Fee bands

Question: are `CONTRACT_FEE_BANDS` actually charged to cash, or only quoted?

## Published bands

`src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS` (39–47), central Iowa 2024/25 &
2025/26, tolerance ±0.5¢/bu:

| Band | Range (¢/bu) | Midpoint used by code |
|---|---|---|
| `htaLock` | 2–4 | `htaLockFeeCentsPerBu()` = 3 |
| `htaRoll` | 3–5 | `htaRollFeeCentsPerBu()` = 4 |
| `htaShortfallCancellation` | 10–15 | `htaShortfallCancellationFeeCentsPerBu()` = 12.5 |
| `basisLock` | 0–2 | `basisLockFeeCentsPerBu()` = 1 |
| `minimumPricePremium` | 15–30 | `minimumPricePremiumCentsPerBu()` = 22.5 |
| `minimumPriceService` | 4 (flat) | 4 |
| `deferredPayStorage` | 5 ¢/bu/month | `deferredPayStorageFeeCents()` |

## What is actually charged

| Band | Live settlement | Result |
|---|---|---|
| `minimumPricePremium` + `minimumPriceService` | `marketing-contracts.ts#signForwardContract` (623–655): `min(26.5, price × 150 bps)` per unit, posted `marketing` debit / `cash` credit. | **Charged** (on `min_price` only). |
| `htaRoll` | `advanced-systems.ts#rollForwardContractTool` posts `marketing`/`cash` (1515–1532) using `contractRollOutcome` (default 4¢/bu). | **Would charge, but the tool is unreachable** (stage 4). |
| `htaShortfallCancellation` | `cancel_forward_contract` fee leg (1883–1901) and `settleDueForwardContracts` relief reconciliation (1049–1068). | **Would charge, but both paths are rejected / unreachable** (stages 5–6). |
| `htaLock` | Only read by `contractFeeBandMenu()` (marketing-contracts.ts:62), `observe-views.ts:1774` and `market-advice.ts:267` (advice truth). `signForwardContract` for `hta`, `priceHtaContract` (726–829) post nothing. | **Never charged.** |
| `basisLock` | Only the menu (`marketing-contracts.ts:77`) and `market-advice.ts:259`. `signForwardContract` basis branch (592–599) posts nothing. | **Never charged.** |
| `deferredPayStorage` | `deferredPayStorageFeeCents` has **zero callers** in `src/`. | **Never charged.** |

`contractFeeBandMenu` (marketing-contracts.ts:57–90) publishes all six lines to `get_contract_terms`,
`get_market_standing` and the observation, so an agent is told about fees that signing never deducts.

## Findings

### B1 [High] Three of six published fee bands never reach cash

- **Where:** `CONTRACT_FEE_BANDS.htaLock`, `.basisLock`, `.deferredPayStorage`
  (`calibrated-finance.ts:39-47`); no settlement caller in `signForwardContract`
  (`marketing-contracts.ts:411-719`) or `priceHtaContract` (726–829);
  `deferredPayStorageFeeCents` (109–122) is an exported function with no caller.
- **Why it matters:** the prompt lens is "priced rolls, spot buybacks and evidence-gated relief must
  pay published fees". A quoted-but-never-charged band makes the published menu dishonest and lets an
  HTA/basis signer believe a fee was paid when cash never moved.
- **Evidence:** source-verified caller inventory (grep over `src/` for each midpoint helper).
- **Fix:** either charge the band at the owning event — `htaLock` on `price_hta` (or HTA signing),
  `basisLock` on basis signing, `deferredPayStorage` when the deferred receivable is booked and per
  month carried to `paymentDay` in `settleDueForwardContracts` — as balanced `marketing`/`cash`
  entries with once-keys, or remove the lines from `contractFeeBandMenu` until a settlement exists.
  Add a calibration/coverage assertion that every `CONTRACT_FEE_BANDS` key has a live posting caller.

### B2 [Medium] In-band caller fee overrides can lower the roll/cancel fee

- **Where:** `contractRollOutcome` accepts a caller `feeCentsPerUnit` anywhere inside the roll band
  (marketing-contracts.ts:1543-1562); `contractCancelOutcome` does the same for
  `cancelFeeCents` (1609–1629). The handlers pass them when positive
  (`advanced-systems.ts:1474,1493` and `1818,1825`).
- **Why:** the "published" default 4¢ or 12.5¢ is not authoritative; a caller can choose 3¢ or 10¢.
  Out-of-band values are ignored (`ignoredFeeOverride`), so the design intentionally trusts in-band
  caller fees.
- **Evidence:** source-verified. Latent today because the roll tool is unreachable and cancel cannot
  commit.
- **Fix:** ignore every caller fee override and echo it in `ignoredArgs`; the engine band midpoint
  should be the only fee.

## Verdict for the stage

**Fails.** One band family is genuinely settled; three bands are quote-only; the two bands that do
have settlement code sit behind broken tools.
