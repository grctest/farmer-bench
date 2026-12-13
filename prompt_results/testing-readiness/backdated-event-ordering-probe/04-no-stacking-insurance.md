# Path 4: no stacking with insurance

Objective 5 - the same loss cannot also collect a full insurance indemnity
through the event seam.

## Intended behaviour

`lat.md/finance-night.md` (Insurance and payroll): the indemnity settles at year
end, and `lat.md/information-programs.md` describes a shared recovery cap
between aid and insurance.

## Source evidence

- The shared cap is `disasterRecoveryCapCents(acres) = acres * maxRate`
  (`src/farmbench/engine/disaster-aid.ts:219-221`).
- Prior recovery = aid funds under the recovery key **plus** settled insurance:
  `disasterRecoveryPaidCents:199-217` calls
  `insuredRecoveryCentsForEvent:171-197`, which counts only policies where
  `policy.settledYear === yearIndex && policy.claimYearIndex === yearIndex`,
  with positive `settledCents`, a matching field, and a `claimLossDay` covered
  by the event.
- The aid decision subtracts that from the cap
  (`evaluateDisasterAid:475-507`).
- Crop insurance settlement runs in the Night pipeline - `insuranceSettlementNight`
  is composed in `src/farmbench/engine/finance-system.ts#createFinanceSystem:176`
  from `src/farmbench/engine/finance/insurance-night.ts`, and per
  `lat.md/finance-night.md:23` it runs only on day 365.

## Assessment

**Gap (MED-2).** The cap is checked only at claim time against insurance that
has *already settled*. An aid claim made before day 365 records its payment and
recovery amount; the day-365 indemnity settlement does not consult the aid
recovery key, so the same event can pay aid first and a full indemnity later.
The reverse order is capped correctly. The per-field recovery key also means
the "same loss" is split by field: two claims on different fields of one filed
event each start from a zero prior recovery (MED-1).

Runtime not re-probed.
