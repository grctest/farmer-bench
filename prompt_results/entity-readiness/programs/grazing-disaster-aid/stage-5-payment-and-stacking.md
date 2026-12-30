# Payment and stacking

## Scope

One state-derived amount posts from the grazing pool, and feed aid or insurance
cannot double-recover the same loss.

## Complete trace

| Trace element | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Pool read | `funds['grazing_disaster'] ?? DISASTER_AID_POOLS_CENTS.grazing` | `src/farmbench/tools/registry/disaster-aid.ts` (163–166); `src/farmbench/engine/disaster-aid.ts#disasterAidPoolRemaining` (272–277) | source-verified |
| Rate application | `Math.round(acres × DISASTER_AID_RATES_CENTS['grazing'])` capped by pool and recovery room | `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (542–550) | source-verified |
| Pool update | `funds['grazing_disaster'] = decision.poolRemainingCents` | `src/farmbench/tools/registry/disaster-aid.ts` (282–294) | source-verified |
| Recovery key | `disaster_recovery:<event>:farm:<year>` (farm-scoped, kind-free) | `src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey` (203–209) | source-verified |
| Recovery cap | `acres × DISASTER_AID_MAX_RATE_CENTS` (12,000) | `src/farmbench/engine/disaster-aid.ts#disasterRecoveryCapCents` (261–263) | source-verified |
| Prior recovery | stored aid recovery + settled insurance on the same event/year | `src/farmbench/engine/disaster-aid.ts#disasterRecoveryPaidCents` (247–259); `#insuredRecoveryCentsForEvent` (211–244) | source-verified |
| Ledger post | `receivables` debit / `gov_payments` credit | `src/farmbench/tools/registry/disaster-aid.ts` (260–276) | source-verified |
| Scheduled grant | `kind: 'grant_payment'`, `dueDay`/`dueYearIndex`, id `AID-<dedupeKey>` | `src/farmbench/tools/registry/disaster-aid.ts` (299–315) | source-verified |
| Night caller | `grantReceiptsNight` pays `cash` debit / `receivables` credit with a once key | `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight` (290–356); wired at `finance-system.ts` (172) | source-verified |
| NAV | `receivables` is valued at par (factor 1) in scoring | `src/farmbench/engine/scoring.ts` (909–910, 1159–1172) | source-verified |
| Insurance stacking | year-end crop settlement clamps indemnity to `disasterRecoveryRoomCents` for the same event | `src/farmbench/engine/finance/insurance-night.ts#disasterRecoveryRoomCents` (140–180) and use (425–435) | source-verified |
| Feed stacking | claim dedupe key is kind-free (`disaster_aid:<event>:<year>`), so a feed claim blocks a grazing claim on the same event and vice versa | `src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey` (76–79) | source-verified |
| Status observation | per-kind pool, required docs, cap and prior recovery | `src/farmbench/engine/disaster-aid.ts#disasterAidStatus` (297–372) | source-verified |

## Evidence matrix

| Check | Result | Evidence class |
|---|---|---|
| Payment is state-derived | **Fail** — acreage is the caller's filed acres, not persisted pasture/forage state (GD-02) | source-verified |
| One payment per event/year | **Pass** — kind-free dedupe key plus `grantReceiptsNight` once key | source-verified |
| Pool cannot go negative | **Pass** — `min(requested, poolRemaining, remainingRecovery)` (545–549), pool stored back | source-verified |
| Feed aid cannot double-recover | **Pass** — a second claim on the same event returns `ALREADY_FILED` regardless of kind | source-verified |
| Insurance cannot double-recover | **Pass** — advance check in `evaluateDisasterAid` and year-end room clamp in `insuranceSettlementNight` | source-verified |
| Recovery cap is farm-scoped, not field-split | **Pass** — `disasterRecoveryKey` ignores field id | source-verified |
| Cap is grazing-rate faithful | **Observation** — cap is `12,000 × acres` (feed rate), twice the grazing rate, so a grazing-only claim never reaches its own cap; intentional shared ceiling | source-verified |
| Payment survives year boundary and NAV | **Partial** — receivable posts at claim and is valued at par; but the 45-day lag is truncated at day 365 (GD-05) | source-verified |

## Outcome

**Partially functional by source.** One provably-once payment path exists and
feed/insurance double-recovery is bounded, but the payment is not state-derived — it is
the caller's filed acreage times 6,000 cents — and the lag truncation distorts the
settlement date near year end.

