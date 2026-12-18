# Stage 3 - Permanence clawback and NAV truth

Test questions: does early exit trigger `ecosystemPermanenceClawback` rather than a clean credit sale, and does `ecosystemNavCents` refuse to credit a failed or clawed-back lot?

Verdict: **PASS**.

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Permanence breach pays twice the credit | `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` (954-993): when `yearsHeld < permanenceYears` -> `clawbackCents = paid x 2`, status `cancelled`, reason `permanence_breach`; a reversal instead claws back `paid x reversalPct / 100` | source-verified |
| Only verified records can be clawed back | same function 960-962 (non-verified -> zero, status verified) | source-verified |
| Years held are day-adjusted | `#ecosystemYearsHeld` (998-1005) | source-verified |
| Pending clawback is a preview | `#ecosystemPendingClawbackCents` (1008-1019), published by `get_ecosystem_markets` (`advanced-systems.ts` 327-330) | source-verified |
| Cancel tool posts the clawback | `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` (1712-1837): `cancelEcosystemEnrollmentRecord` (1744-1749), `fines` debit for the full clawback, cash credit up to available cash, `accounts_payable` credit for the remainder (1770-1799), processor standing hit 1-25 (1808-1816) | source-verified |
| One posting per cancellation | record status becomes `cancelled`; a second call returns `ALREADY_SETTLED` (1730-1732) | source-verified |
| NAV pays only verified, unsettled records | `#ecosystemNavCents` (942-951): zero unless `status === 'verified'` and credits not settled; value = payment - registry fee | source-verified |
| Scored NAV reads only unsettled verified records | `#ecosystemCreditsNavCents` (747-766) filters verified, unsettled and no ledger once key | source-verified |
| Settlement is once-keyed | `ecosystemSettlementOnceKey` (457+), used by the settle tool (`advanced-systems.ts` 2347-2372) | source-verified |

## Trace

Enroll on day 10 (fee posted), verify in the same year (credits issued, status verified): NAV adds `payment - fee` in the signed bucket. Settle: cash receives the full payment under a once key, and both NAV readers now return zero for the record (settled). Cancel before the permanence window instead of settling: `yearsHeld` (0) < `permanenceYears` (min of program permanence and contract years, at least 1), so the clawback is `2 x payment`; the tool sets the record to `cancelled`, debits `fines` by the full amount, pays what cash allows, books the rest as payable and docks processor standing. After that the record is no longer verified, so NAV contributes zero in both bases.

A failed (rejected) record is never verified, so it contributes zero NAV both before and after rejection; the registry fee is a sunk expense.

## Codes and score effects

- `cancel_ecosystem_enrollment` returns `OK` with `yearsHeld`, `clawbackCents`, `reason` (`permanence_breach` or `reversal`), `buyerStandingBefore/After`; `ALREADY_SETTLED` on a repeat; `UNKNOWN_PROGRAM` without catalog.
- NAV: signed bucket, zero for non-verified, settled or cancelled records.
- Cash/AP: clawback fine; standing: negative.

## Observation

`ecosystemNavCents` subtracts the registry fee from the credit value even though the fee was already expensed in cash at enrollment. This is the documented "net of the registry fee" rule (`lat.md/marketing-channels.md`), so it is recorded as an intentional conservative mark, not a finding: before settlement NAV understates the eventual cash by the fee.

## Why this is a pass

The early-exit path is a real, persisted, once-only penalty that is strictly larger than the credit, and both NAV readers are status- and settlement-gated, so a failed or clawed-back lot cannot be counted.
