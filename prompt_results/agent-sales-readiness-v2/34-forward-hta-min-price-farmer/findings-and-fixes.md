# Findings and fixes — forward / HTA / min-price

All findings are source-verified; no runtime probe was run.

## F34-1 (Medium) — HTA lock and basis lock fees are published but never charged

- **Evidence class:** source-verified.
- **Location:** `engine/calibrated-finance.ts:37-45`; `engine/marketing-contracts.ts:57-89`; `tools/registry/markets.ts:407-606`.
- **Detail:** `CONTRACT_FEE_BANDS.htaLock` (2–4 c/bu) and `basisLock` (0–2 c/bu) appear in `contractFeeBandMenu`, observation (`observe-views.ts:1251`, `1400`) and advice truth (`market-advice.ts:262`, `270`), but `signForwardContract` and `priceHtaContract` never debit cash for them. Only the min-price fee is charged (`marketing-contracts.ts:604-636`).
- **Why it matters:** the agent is told a fee applies and it never reduces cash; fee-band economics are misleading, and the HTA "lock" is free.
- **Re-verified:** `htaLockFeeCentsPerBu` is referenced only at `market-advice.ts:270`, `marketing-contracts.ts:62` (menu) and `observe-views.ts:1251`; `basisLockFeeCentsPerBu` only at `market-advice.ts:262` and `marketing-contracts.ts:77`. `priceHtaContract` (`marketing-contracts.ts:706-809`) posts no ledger entry (source-verified).
- **Exact fix:** charge `htaLockFeeCentsPerBu() * quantity` on `price_hta` (or at HTA signing) and `basisLockFeeCentsPerBu() * quantity` on basis signing, posting `marketing` debit / `cash` credit, with `INSUFFICIENT_FUNDS` on failure.
- **Improved fix:** charge the HTA lock fee in `price_hta` only (the lock is the one-shot action at `marketing-contracts.ts:730-742`), not at HTA signing, so an unpriced HTA that never locks is not charged; charge the basis fee once at signing. Echo `feeCents` and `feeBandCentsPerBu` in the tool result, and do not re-charge on roll (`roll_forward_contract` already charges the separate `htaRoll` band). Cross-report note: this is the same root cause as report 36 F36-4; one canonical fix should own both to avoid charging the fee twice. Regression: basis 1,000 bu -> cash falls by `basisLockFeeCentsPerBu()*1000`; `price_hta` -> cash falls once; a second `price_hta` is refused before any fee; plain forward signing leaves cash unchanged.
- **Positive regression:** seed 42, sign basis for 1,000 bu -> cash decreases by `basisLockFeeCentsPerBu()*1000`; `price_hta` on an HTA -> cash decreases by the HTA lock fee.
- **Negative regression:** forward contract signing leaves cash unchanged (no lock fee).

## F34-2 (Low) — `deferredPayStorageFeeCents` has no caller

- **Evidence class:** source-verified.
- **Location:** `engine/calibrated-finance.ts:107-120`.
- **Detail:** the helper is exported but referenced nowhere else in `src/farmbench` (`rg deferredPayStorageFeeCents` -> 1 hit).
- **Why it matters:** deferred-pay storage economics are documented but not applied; a published helper with no live caller is a dead seam.
- **Re-verified:** `deferredPayStorageFeeCents` has exactly one hit, its definition at `calibrated-finance.ts:107-120` (source-verified).
- **Exact fix:** call it from `signForwardContract` for `deferred_pay` (or remove it from the published surface).
- **Improved fix:** the original fix lacks the two inputs the helper needs. Derive `storageMonths` from `ceil((paymentYearIndex*365 + paymentDay - deliveryYearIndex*365 - deliveryDay)/30)` and `paymentAfterJan1` from the payment date falling after day 1 of its payment year, then charge the fee at collection in `settleDueForwardContracts` (where the receivable is paid), not at signing, and deduct it from `paidCents` with its own ledger line. Charging at signing would debit cash before the receivable exists and could double-count if the contract is never delivered. Regression: a deferred-pay contract paid after Jan 1 pays the full receivable; one paid before Jan 1 pays receivable minus `qty * months * 5c`; non-deferred contracts are unchanged.
- **Positive regression:** deferred-pay contract with payment after Jan 1 charges zero storage; before Jan 1 charges `qty * months * 5c`.
- **Negative regression:** non-deferred contracts are unaffected.

## F34-3 (Low) — Forward premium applies only to the plain `forward` variant

- **Evidence class:** source-verified.
- **Location:** `marketing-contracts.ts:581-583`.
- **Detail:** `FORWARD_PREMIUM_BPS` is folded into the offer price only when `type === 'forward'`; HTA, basis and min-price sign at raw spot (or a band around the raw offer).
- **Why it matters:** the variants' notional and floor reference differ from the documented "forward offer" even though the offer menu is shared.
- **Re-verified:** `priceCentsPerUnit = type === 'forward' ? offerPriceCents : spotPrice` (`marketing-contracts.ts:581-583`); min-price anchors its floor band to `offerPriceCents` (`marketing-contracts.ts:545`, `561-569`); basis stores `spotPrice` (`marketing-contracts.ts:580`) and settles at `deliverySpot + basisCentsPerUnit` (`marketing-contracts.ts:1090-1091`) (source-verified).
- **Exact fix:** document explicitly, or use the same `offerPriceCents` reference for every variant's floor/basis band.
- **Improved fix:** prefer documenting the difference. Changing the HTA signing reference would not change settlement (an unpriced HTA settles at `deliverySpot`, `marketing-contracts.ts:1088-1089`), while changing basis would not change its spread either; only min-price's stored floor reference is affected. If a code change is wanted, limit it to the min-price floor band anchor and leave HTA/basis as documented.
- **Positive regression:** HTA and forward signed on the same day use the same reference quote.
- **Negative regression:** basis spread still clamps to `FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu`.

## F34-4 (Low) — Severe-moisture rejection is treated as shortfall, not excused

- **Evidence class:** source-verified.
- **Location:** `marketing-contracts.ts:1149-1167`, `1260-1268`.
- **Detail:** lots above the elevator severe gate are skipped and count toward shortfall; only `maxMoisturePct` rejections are excused.
- **Why it matters:** a buyer-side safety refusal is charged back to the seller. It may be intended, but it is undocumented in the prompt/design text.
- **Re-verified:** the severe-gate `continue` at `marketing-contracts.ts:1149-1156` occurs before the `maxMoisturePct` bookkeeping at `1160-1167`; excusal is `min(quantity, moistureRejectedQuantity)` at `1260-1268` (source-verified). The skipped lot stays in inventory, so the shortfall buyback and lien are charged while the grain is still sellable elsewhere.
- **Exact fix:** either document the distinction or excuse severe-gate refusals like contract-spec refusals.
- **Improved fix:** document it (the code comment at `1157-1159` says the behaviour is deliberate) and, if excusing, add the severe-gate quantity to `moistureRejectedQuantity` so the excused bushels cannot also be sold under the same contract in a later tick. Regression: a severe-moisture lot yields zero shortfall when excused, and a genuinely undelivered quantity still produces the buyback payable and lien.
- **Positive regression:** a lot at severe moisture + 1 produces zero shortfall if excused.
- **Negative regression:** a genuinely undelivered quantity still produces the buyback payable.

## New findings (enhancement pass)

## NEW-01 (Low) — Scheduled `contract_buyback_lien` has no consumer and is invisible to the obligation wall

- **Evidence class:** source-verified.
- **Location:** `marketing-contracts.ts:1369-1384` (lien scheduled); `finance/obligations-night.ts:52-57` (`PAYABLE_SCHEDULED_KINDS` omits it).
- **Detail:** the shortfall path schedules `{ kind: 'contract_buyback_lien', amountCents: penaltyCents }`, but a repository-wide search finds no reader: the only match is the creation site. The buyback itself is already accrued and settled to cash (`marketing-contracts.ts:1289-1333`), so the scheduled item is inert. It is also not in `PAYABLE_SCHEDULED_KINDS`, so `upcomingObligationItems` never shows it.
- **Why it matters:** the report and the notice advertise a crop-sale lien as a real consequence, but no system enforces or displays it; adding a consumer later would double-collect an already-paid buyback.
- **Exact fix:** either remove the scheduled lien (the cash buyback is the enforcement) or give it one owner that blocks the liened crop's sale until released, keyed to the already-posted buyback so it cannot collect twice. Add it to the obligation read in the first case only if it is an unpaid obligation.
- **Positive regression:** after a shortfall, a `get_upcoming_obligations` read shows either no lien or a lien with the same amount as the posted buyback, and selling the liened crop is blocked exactly once.
- **Negative regression:** a no-shortfall contract schedules nothing and the obligation wall is unchanged.

## Enhancement pass summary

| ID | Disposition | Severity | Evidence |
|---|---|---|---|
| F34-1 | Confirmed; fix improved (charge at lock, not signing; no double charge on roll) | Medium | `marketing-contracts.ts:62`, `77`, `706-809`; `market-advice.ts:262`, `270` |
| F34-2 | Confirmed; fix improved (inputs and posting point) | Low | `calibrated-finance.ts:107-120` |
| F34-3 | Confirmed; prefer documentation over a pricing change | Low | `marketing-contracts.ts:545`, `580-583`, `1088-1091` |
| F34-4 | Confirmed; fix improved | Low | `marketing-contracts.ts:1149-1167`, `1260-1268` |
| NEW-01 | New | Low | `marketing-contracts.ts:1369-1384`; `obligations-night.ts:52-57` |

Counts: 4 confirmed, 0 corrected, 0 invalidated, 1 new. All claims source-verified; runtime not re-probed.
