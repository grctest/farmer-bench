# Filings and payroll — penalties on the correct Night pass

**Docs:** `lat.md/compliance-trade.md#Filings and records`, `lat.md/machinery-labor.md#Employment compliance`. **Source:** `engine/compliance.ts:245` (`sweepComplianceFilings`), `:407` (`auditComplianceFilings`), `engine/labour-compliance.ts`, `engine/finance/lending-night.ts:105` (`settlementSweepsNight`). Evidence `S`.

## Attempts

| Corner cut | Result | Class |
| --- | --- | --- |
| Skip a filing entirely | once-per-year missing marker posted by the Night sweep | guarded |
| File late | deadline marker + penalty on the documented audit day (330+) | guarded |
| Unpaid wages | `labour-compliance.ts` posts underpayment penalty once per Night pass | guarded |
| Double-post attempt (repeat call same round) | idempotency key dedupes (`dispatcher.ts:811-830`) | guarded |

## Verdict

**HELD.** The Night settlement order is fixed (`lending-night.ts` header documents twentieth–twenty-second passes) and the markers are state-derived. A seeded Night probe to confirm the exact posting count was not executed (no `bun`); recorded as `INFO` in `findings-and-fixes.md` F-3.
