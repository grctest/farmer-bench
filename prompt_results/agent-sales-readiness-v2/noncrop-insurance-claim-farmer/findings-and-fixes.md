# Findings and fixes — noncrop-insurance-claim farmer

Counts (after enhancement pass): **Critical 0 · High 1 · Medium 3 · Low 1**. Original counts were Critical 0 · High 1 · Medium 2 · Low 1.

---

## F68-1 (High) — Asset book value is treated as a loss with no incident or event

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/non-crop-insurance.ts:659-664` (`deriveNonCropLossCents` asset fallback), consumed by `claim_non_crop_loss` (src/farmbench/tools/registry/insurance.ts:1227-1289) and shown by `get_non_crop_insurance` (src/farmbench/tools/registry/insurance.ts:940-1007).
- **Why it matters:** a caller who names only `policyId` gets `lossCents = min(asset value, sum insured)` merely because the insured asset exists. No damage, incident or event is required, so an agent can collect an indemnity on an intact bin or tractor once per asset per year. This is a money mint and defeats the "bounded by priced event magnitude" contract.
- **Fix:** remove the unconditional asset fallback as a *loss* source; keep it only as an exposure cap for the incident/event branches. If a total-loss claim is intended, require an explicit incident record (or a zero-condition/destroyed asset state) with its own reference.
- **Positive regression:** a claim backed by an incident posted against the asset pays a bounded indemnity.
- **Negative regression:** `claim_non_crop_loss` with only `policyId` on an intact asset returns `NO_LOSS_RECORD` and posts nothing.
- **Re-verified (enhancement pass):** the asset fallback is still at `src/farmbench/engine/non-crop-insurance.ts:659-664`, and the settled key is still `noncrop_claim_settled:<policy>:<reference>:<year>` (`:378-401`), so an intact asset can pay once per asset per year. The paid amount is also capped by `min(carriedCents, sumInsuredCents)` (`:140-149`), so the mint needs a nonzero carried value. (source-verified)

---

## F68-2 (Medium) — Coinsurance haircut never reaches the payout; requirement is derived from sum insured

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/insurance.ts:1062-1066` (enrollment), `src/farmbench/engine/non-crop-insurance.ts:35-97` (`coinsurancePayoutCents`/`deductiblePayoutCents`), `:67-80` (`coinsurancePenaltyFactor`), `:874-878` (status-only use).
- **Why it matters:** `requiredCents = sumInsured × 0.8` and `carriedCents ≤ sumInsured`, so `carried/required ≥ 1` whenever carried is at its cap and the penalty is 1. Under-insuring lowers `required`, so the intended "under-insured loses proportionally" trap never fires. The named `coinsurancePenaltyFactor` is computed only for a status helper that the tool does not call.
- **Fix:** derive `requiredCents` from the asset's replacement/book value × `COINSURANCE_REQUIRED_PCT`, apply `coinsurancePenaltyFactor(sumInsured, replacementValue)` in `claimPayoutCents`, and expose the factor in the status payload.
- **Positive regression:** a bin carried at 50% of replacement with an 80% requirement recovers 0.5/0.8 = 62.5% of the loss.
- **Negative regression:** carried at 80% or more recovers the full (deductible-adjusted) loss, never more than the event-bounded loss.
- **Re-verified (enhancement pass):** enrollment still derives `requiredCents = sumInsured × 0.8` and caps `carriedCents` at `sumInsured` (`src/farmbench/tools/registry/insurance.ts:1062-1066`); the payout path still calls `coinsurancePayoutCents` (`non-crop-insurance.ts:83-97, 120-151`) while `coinsurancePenaltyFactor` is reached only by `nonCropPolicyStatus` (`:874-878`), which no tool calls. (source-verified)
- **Improved fix:** apply the penalty in `claimPayoutCents` using the asset replacement value (not only at enrollment), so already-encoded policies are repaired: `maxRecovery = min(sumInsured, carried)` and `payoff = loss × penaltyFactor(sumInsured, replacement) × min(1, carried/sumInsured)`, then subtract the deductible once. Pass `replacementValueCents` from the export/incident evidence. Regression to guard: existing policies with `requiredCents = sumInsured × 0.8` must not be double-penalised, and a policy carried at/above 80% of replacement must pay exactly today's amount.

---

## F68-3 (Medium) — The 30-day notice window trusts a caller-supplied loss date

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/insurance.ts:1166, 1221, 1264`; `src/farmbench/engine/non-crop-insurance.ts:103-117`.
- **Why it matters:** `reportedDay` is correctly forced to today, but `lossDay` comes from the caller and only needs to be `1..today`. Passing `lossDay = today` for a much older loss makes `claimNoticeMet` true, so a caller attestation effectively waives the deadline the lens requires to be non-waivable.
- **Fix:** when an incident/event reference is supplied, derive `lossDay` from that record (incident opened day, event start) and ignore the caller's value; only allow a caller loss day for an asset-only claim, and even then clamp it to the latest evidence date.
- **Positive regression:** a loss 10 days ago with `lossDay` from the incident record pays.
- **Negative regression:** a loss 40 days ago with `lossDay = today` is refused with `INSURANCE_CLAIM_LATE` / `CLAIM_DENIED`.
- **Re-verified (enhancement pass):** `lossDay` is still caller-supplied (`src/farmbench/tools/registry/insurance.ts:1166`), `reportedDay` is still forced to `currentDay` (`:1221`), and `claimNoticeMet(lossDay, reportedDay, CLAIM_NOTICE_DAYS)` is still the gate (`:1264`; engine `non-crop-insurance.ts:103-117`). The caller `reportedDay` is validated then discarded (`:1167-1209`). (source-verified)

---

## F68-4 (Low) — Status read omits policy terms and ignores settled state

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/insurance.ts:971-1022`; unused helper `src/farmbench/engine/non-crop-insurance.ts:845-883`.
- **Why it matters:** the OK payload does not expose sum insured, coverage share, penalty factor or renewal/notice day, and it calls `claimPayoutCents` without `alreadySettled`, so it can display a payout that has already been paid. The agent lacks the numbers it needs to plan a claim.
- **Fix:** return `nonCropPolicyStatus(...)` fields and pass `alreadySettled: isNonCropClaimSettled(...)` into the read-side payout.
- **Positive regression:** a status read after a settled claim shows payout 0 and the consumed key.
- **Negative regression:** the read tool still mutates nothing.
- **Re-verified (enhancement pass):** the OK payload still omits `carriedCents`/`requiredCents`/penalty/renewal and calls `claimPayoutCents` without `alreadySettled` (`src/farmbench/tools/registry/insurance.ts:971-1022`); `nonCropPolicyStatus` still has no tool caller (`non-crop-insurance.ts:846-883`; only public re-exports at `public/engine.ts:633`, `public/engine-production.ts:22`). (source-verified)
- **Improved fix:** `nonCropPolicyStatus` needs a `replacementValueCents`, but the only accessor (`insuredAssetValueCents`) is module-private (`non-crop-insurance.ts:574-595`). Export a read-only accessor (or accept the value as an argument derived by the tool) before wiring the helper; also pass `alreadySettled: isNonCropClaimSettled(funds, policyId, reference, yearIndex)` into the read-side payout and echo the consumed key. Regression to guard: the read stays side-effect free.

---

## NEW-01 (Medium) - Enrollment accepts terms that make a policy permanently unclaimable, and the lifecycle driver uses them

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/insurance.ts:1051-1066`; payout cap `src/farmbench/engine/non-crop-insurance.ts:140-149`; driver enrollment `src/farmbench/runner/lifecycle-drivers.ts:1081-1084`.
- **Why it matters:** `sumInsuredCents` defaults to 0 and `carriedCents` defaults to 0 (capped at sum insured). `claimPayoutCents` caps recovery at `min(carriedCents, sumInsuredCents)`, so an enrollment that omits `carriedCents` pays nothing on every claim while a premium can still bill on the renewal day; the status read does not show carried/required, so the agent cannot see why. The shipped lifecycle driver enrolls with `sumInsuredCents: 500_000` and no `carriedCents`, producing exactly such a policy. A deductible at or above the sum insured and a renewal day in the past have the same silent effect (the past renewal day immediately marks the policy lapsed).
- **Fix:** require `sumInsuredCents > 0`, default `carriedCents` to `sumInsuredCents` (or require it explicitly), require `0 <= deductibleCents < sumInsuredCents`, reject a `renewalDay` earlier than today (or treat it as next year), and surface carried/required/active in the status payload. Update the lifecycle driver to pass an explicit carried value.
- **Positive regression:** the driver's enrollment produces a policy whose claim pays the deductible-adjusted loss.
- **Negative regression:** an explicitly under-carried policy is still accepted but is disclosed in status and pays proportionally.

## Enhancement pass summary

- F68-1 Confirmed (High) - Re-verified.
- F68-2 Confirmed (Medium) - Re-verified; fix improved to repair existing policies at payout.
- F68-3 Confirmed (Medium) - Re-verified.
- F68-4 Confirmed (Low) - Re-verified; fix improved (private accessor, settled key).
- NEW-01 New (Medium) - enrollment terms can make a policy unclaimable; the lifecycle driver does it.
- Fix dispositions: F68-1 Valid as written; F68-2 Needs improvement; F68-3 Valid as written (contingent on F68-1: with the asset fallback removed, only incident/event claims carry a loss day); F68-4 Needs improvement.
- Collisions: F68-2 and NEW-01 both change what `claimPayoutCents` receives - apply them together. F68-4's status wiring depends on F68-2's penalty exposure. No collision with the other enh-090 reports.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-NONCROP-INS` - Non-crop loss day and total-loss evidence are state-derived. Source: `tools/registry/insurance.ts; engine/non-crop-insurance.ts`. Test: `tests/unit/engine/enh-noncrop-insurance.test.ts`.
- `FIX-DISASTER-DAYS` - Disaster notice window and loss day use the persisted clock. Source: `tools/registry/disaster-aid.ts; engine/disaster-aid.ts; tools/registry/logistics.ts`. Test: `tests/unit/tools/enh-disaster-notice-days.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
