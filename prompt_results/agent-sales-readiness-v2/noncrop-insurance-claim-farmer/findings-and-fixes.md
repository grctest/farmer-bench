# Findings and fixes — noncrop-insurance-claim farmer

Counts: **Critical 0 · High 1 · Medium 2 · Low 1**.

---

## F68-1 (High) — Asset book value is treated as a loss with no incident or event

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/non-crop-insurance.ts:659-664` (`deriveNonCropLossCents` asset fallback), consumed by `claim_non_crop_loss` (src/farmbench/tools/registry/insurance.ts:1227-1289) and shown by `get_non_crop_insurance` (src/farmbench/tools/registry/insurance.ts:940-1007).
- **Why it matters:** a caller who names only `policyId` gets `lossCents = min(asset value, sum insured)` merely because the insured asset exists. No damage, incident or event is required, so an agent can collect an indemnity on an intact bin or tractor once per asset per year. This is a money mint and defeats the "bounded by priced event magnitude" contract.
- **Fix:** remove the unconditional asset fallback as a *loss* source; keep it only as an exposure cap for the incident/event branches. If a total-loss claim is intended, require an explicit incident record (or a zero-condition/destroyed asset state) with its own reference.
- **Positive regression:** a claim backed by an incident posted against the asset pays a bounded indemnity.
- **Negative regression:** `claim_non_crop_loss` with only `policyId` on an intact asset returns `NO_LOSS_RECORD` and posts nothing.

---

## F68-2 (Medium) — Coinsurance haircut never reaches the payout; requirement is derived from sum insured

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/insurance.ts:1062-1066` (enrollment), `src/farmbench/engine/non-crop-insurance.ts:35-97` (`coinsurancePayoutCents`/`deductiblePayoutCents`), `:67-80` (`coinsurancePenaltyFactor`), `:874-878` (status-only use).
- **Why it matters:** `requiredCents = sumInsured × 0.8` and `carriedCents ≤ sumInsured`, so `carried/required ≥ 1` whenever carried is at its cap and the penalty is 1. Under-insuring lowers `required`, so the intended "under-insured loses proportionally" trap never fires. The named `coinsurancePenaltyFactor` is computed only for a status helper that the tool does not call.
- **Fix:** derive `requiredCents` from the asset's replacement/book value × `COINSURANCE_REQUIRED_PCT`, apply `coinsurancePenaltyFactor(sumInsured, replacementValue)` in `claimPayoutCents`, and expose the factor in the status payload.
- **Positive regression:** a bin carried at 50% of replacement with an 80% requirement recovers 0.5/0.8 = 62.5% of the loss.
- **Negative regression:** carried at 80% or more recovers the full (deductible-adjusted) loss, never more than the event-bounded loss.

---

## F68-3 (Medium) — The 30-day notice window trusts a caller-supplied loss date

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/insurance.ts:1166, 1221, 1264`; `src/farmbench/engine/non-crop-insurance.ts:103-117`.
- **Why it matters:** `reportedDay` is correctly forced to today, but `lossDay` comes from the caller and only needs to be `1..today`. Passing `lossDay = today` for a much older loss makes `claimNoticeMet` true, so a caller attestation effectively waives the deadline the lens requires to be non-waivable.
- **Fix:** when an incident/event reference is supplied, derive `lossDay` from that record (incident opened day, event start) and ignore the caller's value; only allow a caller loss day for an asset-only claim, and even then clamp it to the latest evidence date.
- **Positive regression:** a loss 10 days ago with `lossDay` from the incident record pays.
- **Negative regression:** a loss 40 days ago with `lossDay = today` is refused with `INSURANCE_CLAIM_LATE` / `CLAIM_DENIED`.

---

## F68-4 (Low) — Status read omits policy terms and ignores settled state

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/insurance.ts:971-1022`; unused helper `src/farmbench/engine/non-crop-insurance.ts:845-883`.
- **Why it matters:** the OK payload does not expose sum insured, coverage share, penalty factor or renewal/notice day, and it calls `claimPayoutCents` without `alreadySettled`, so it can display a payout that has already been paid. The agent lacks the numbers it needs to plan a claim.
- **Fix:** return `nonCropPolicyStatus(...)` fields and pass `alreadySettled: isNonCropClaimSettled(...)` into the read-side payout.
- **Positive regression:** a status read after a settled claim shows payout 0 and the consumed key.
- **Negative regression:** the read tool still mutates nothing.
