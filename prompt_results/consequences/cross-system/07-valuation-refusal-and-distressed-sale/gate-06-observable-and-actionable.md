# Gate 6 — Observable and actionable

`buildObservation`, food-safety status, the elevator matrix and alerts disclose cause, severity, ids, deadline and enabling tool before the sale is lost. Evidence class: **source-verified**; registration of every enabling tool checked in the tool registry. Runtime not re-probed.

| Condition | Earliest observation | Discloses | Enabling tool | Registered? |
|---|---|---|---|---|
| Low grade / heat damage | sale result `grade`, `gradeDiscountCents`, `canonicalGradeHaircutCents`, `mycotoxinRisk` (elevator data 2100-2113); saleable-lot quality factors on the market desk | grade label, haircut, risk index | `manage_storage` (`dry_batch`) / `get_crop_guide` | yes |
| Wet grain | `ELEVATOR_REJECTED` with `severeMoistureGatePct`, `moisturePct`, `action: dry_batch` (elevator 1486-1490; spot 507-520) | cause + target moisture | `manage_storage` | yes |
| Lot hold / quarantine | `lotGradeHoldQuarantineBlock` code on the refusal plus `get_food_safety_status` | code (`RESIDUE_HOLD_ACTIVE`/`UNSOUND_LOT`) and enabling tool | `get_food_safety_status`, `sample_lot`, `dispose_contaminated_eggs` | yes |
| Withdrawal | herd detail `withdrawal` (product, days remaining) from `herdWithdrawalClocks`; sell readouts publish the countdown | blocking treatment and days | `manage_livestock action:treat` | yes |
| Standstill | `STANDSTILL_BLOCK` with `daysRemaining`; standstill status action | days remaining | `manage_livestock action:standstill_status` | yes |
| Buyer suspension | structural refusal `BUYER_SUSPENDED` with `enablingTool`; `get_market_standing` readout | buyer id, cause (`band` vs `list`) | `appeal_contract_default` (listed) or `get_market_standing` (band) | yes |
| Missed delivery window | contract delivery/payment deadlines in `namedDeadlines`; `deliveryWindowMissed` and `deliveryDaysLate` on the spot result | due day, lateness | `schedule_delivery` | yes |
| Lien | sale refusal `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` `pay_off_lien`/`release_lien`; `lienSaleStatusForLot` badge | lot id, payoff vs release stage | `pay_off_lien`, `release_lien` | yes |
| Forced-liquidation window | `forcedWindowDeadline` published in observation (observe.ts:3591) with haircut gap and affected ids | haircut cents, affected ids, severity | `sell_spot` | yes |
| Speciality downgrade | sale result `grade` ending `_downgraded`, failed-lot price | downgraded grade | `sign_specialty_contract`, `file_specialty_document` | yes |

Enabling-tool integrity is enforced at the observation boundary: `validateRegisteredToolReference` (`src/farmbench/engine/enabling-tool-integrity.ts`) rejects `EMPTY_REFERENCE`/`UNKNOWN_TOOL` once the registry names are installed, and legacy aliases are remapped by `ENABLING_TOOL_NAME_ALIASES`.

## Caveat found

`forcedWindowDeadline` names `sell_spot` even when the farm is already bankrupt (`bankruptcyReason !== null`). After bankruptcy the dispatcher blocks that call through `isTerminatedCallBlocked` (`src/farmbench/runner/invoke-guards.ts`), allowing only `reflect` and `get_*` reads. The deadline is therefore fully actionable only in the `imminent` branch (insolventDays ≥ 2 or exhausted credit with negative cash); once the terminal reason exists the pointer is a dead end for mutation. This is recorded for the accountability prompt (12) and does not change gate 6's disclosure verdict.

## Verdict

Gate 6 passes on disclosure: every sampled condition names a cause, an affected id, and a resolvable tool. The one exception is the post-bankruptcy forced-window pointer above.
