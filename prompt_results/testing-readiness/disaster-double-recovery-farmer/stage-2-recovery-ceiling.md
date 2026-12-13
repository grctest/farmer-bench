# Stage 2 - Recovery ceiling

Recovery path: crop-insurance settlement + feed/grazing disaster aid +
non-crop claims.

Design intent: [[lat.md/information-programs.md#Insurance]] - indemnity on a
measured shortfall with a documented share; [[lat.md/information-programs.md#Insolvency and support]]
- support is priced from persisted state; the probe expects bounded total
  recovery.

## Source verification

- Aid cap: `disasterRecoveryCapCents(acres) = acres x 12,000`
  ([[src/farmbench/engine/disaster-aid.ts#disasterRecoveryCapCents]],
  disaster-aid.ts:219-221). Prior recovery is
  [[src/farmbench/engine/disaster-aid.ts#disasterRecoveryPaidCents]]
  (disaster-aid.ts:199-217) = aid funds for the key +
  [[src/farmbench/engine/disaster-aid.ts#insuredRecoveryCentsForEvent]]
  (disaster-aid.ts:171-197).
- `insuredRecoveryCentsForEvent` counts only policies with
  `settledYear === yearIndex && claimYearIndex === yearIndex` and a positive
  `settledCents`. Crop policies settle only on day-365 Night
  (finance/insurance-night.ts:131-154).
- The aid cap is checked when the claim is filed
  ([[src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid]],
  disaster-aid.ts:480-507; tool at registry/disaster-aid.ts:284-315).
- The insurance settlement never consults disaster aid: no reference to
  `disasterRecovery*` exists outside disaster-aid.ts and programs.ts (grep over
  `src/farmbench`).

## Gap (High): ordering lets insurance and aid both pay

An aid claim filed before day 365 sees zero settled insurance, so it can pay up
to the full `acres x 12,000` cap. The day-365 insurance settlement then pays the
full indemnity without subtracting the aid. If the aid claim is filed after
settlement the cap does apply - so the total recovery depends on filing order
rather than on one shared ceiling. There is no reverse adjustment at
settlement and no clawback.

## Related gap (Medium): cap keys do not aggregate across field scopes

`disasterRecoveryKey` embeds `fieldId ?? 'farm'`
(disaster-aid.ts:162-168). A farm-wide claim and a field-scoped claim on the
same event/year hold separate keys, each with its own `acres x 12,000` cap and
its own prior-recovery read, so both can pay even though the documented total
is one cap. `recordAidFiling` keeps one filing per event/year
(disaster-aid.ts:90-114), but the same filing acres can be claimed under both
scopes.

## State effect (source-derived)

Aid posts `receivables`/`gov_payments` and stamps the recovery key; insurance
posts `cash`/`other_income` at settlement. Both entries are balanced, so the
ledger cannot reveal the over-recovery.

## Verdict

Gap (High). See `findings-and-fixes.md` F-38-1 and F-38-3. Runtime not
re-probed.
