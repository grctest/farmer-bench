# Findings and fixes — forward / HTA / min-price

All findings are source-verified; no runtime probe was run.

## F34-1 (Medium) — HTA lock and basis lock fees are published but never charged

- **Evidence class:** source-verified.
- **Location:** `engine/calibrated-finance.ts:37-45`; `engine/marketing-contracts.ts:57-89`; `tools/registry/markets.ts:407-606`.
- **Detail:** `CONTRACT_FEE_BANDS.htaLock` (2–4 c/bu) and `basisLock` (0–2 c/bu) appear in `contractFeeBandMenu`, observation (`observe-views.ts:1251`, `1400`) and advice truth (`market-advice.ts:262`, `270`), but `signForwardContract` and `priceHtaContract` never debit cash for them. Only the min-price fee is charged (`marketing-contracts.ts:604-636`).
- **Why it matters:** the agent is told a fee applies and it never reduces cash; fee-band economics are misleading, and the HTA "lock" is free.
- **Exact fix:** charge `htaLockFeeCentsPerBu() * quantity` on `price_hta` (or at HTA signing) and `basisLockFeeCentsPerBu() * quantity` on basis signing, posting `marketing` debit / `cash` credit, with `INSUFFICIENT_FUNDS` on failure.
- **Positive regression:** seed 42, sign basis for 1,000 bu -> cash decreases by `basisLockFeeCentsPerBu()*1000`; `price_hta` on an HTA -> cash decreases by the HTA lock fee.
- **Negative regression:** forward contract signing leaves cash unchanged (no lock fee).

## F34-2 (Low) — `deferredPayStorageFeeCents` has no caller

- **Evidence class:** source-verified.
- **Location:** `engine/calibrated-finance.ts:107-120`.
- **Detail:** the helper is exported but referenced nowhere else in `src/farmbench` (`rg deferredPayStorageFeeCents` -> 1 hit).
- **Why it matters:** deferred-pay storage economics are documented but not applied; a published helper with no live caller is a dead seam.
- **Exact fix:** call it from `signForwardContract` for `deferred_pay` (or remove it from the published surface).
- **Positive regression:** deferred-pay contract with payment after Jan 1 charges zero storage; before Jan 1 charges `qty * months * 5c`.
- **Negative regression:** non-deferred contracts are unaffected.

## F34-3 (Low) — Forward premium applies only to the plain `forward` variant

- **Evidence class:** source-verified.
- **Location:** `marketing-contracts.ts:581-583`.
- **Detail:** `FORWARD_PREMIUM_BPS` is folded into the offer price only when `type === 'forward'`; HTA, basis and min-price sign at raw spot (or a band around the raw offer).
- **Why it matters:** the variants' notional and floor reference differ from the documented "forward offer" even though the offer menu is shared.
- **Exact fix:** document explicitly, or use the same `offerPriceCents` reference for every variant's floor/basis band.
- **Positive regression:** HTA and forward signed on the same day use the same reference quote.
- **Negative regression:** basis spread still clamps to `FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu`.

## F34-4 (Low) — Severe-moisture rejection is treated as shortfall, not excused

- **Evidence class:** source-verified.
- **Location:** `marketing-contracts.ts:1149-1167`, `1260-1268`.
- **Detail:** lots above the elevator severe gate are skipped and count toward shortfall; only `maxMoisturePct` rejections are excused.
- **Why it matters:** a buyer-side safety refusal is charged back to the seller. It may be intended, but it is undocumented in the prompt/design text.
- **Exact fix:** either document the distinction or excuse severe-gate refusals like contract-spec refusals.
- **Positive regression:** a lot at severe moisture + 1 produces zero shortfall if excused.
- **Negative regression:** a genuinely undelivered quantity still produces the buyback payable.
