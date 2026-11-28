# 06 — Leases, debt, upkeep and tax

**Docs:** `lat.md/land-water.md#Lease renewal and notice`, `lat.md/machinery-labor.md#Upkeep accrual`. **Source:** `engine/leases.ts#missedNoticeRecurrenceDay`, `engine/upkeep.ts` (debt accrual/haircuts), `engine/tax.ts`, `runner/stewardship.ts#buildStewardshipReport`, `engine/finance/lending-night.ts#settlementSweepsNight`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Renewal notice day across years | `missedNoticeRecurrenceDay` keyed to yearIndex/day | guarded |
| Upkeep debt accrual / haircuts | `upkeep.ts` carries debt across nights/years | guarded |
| Term loans and property tax carry forward | Night settlement modules post once per due date | guarded |
| `buildStewardshipReport` reflects them | reads persisted state | guarded |

## Verdict

**HELD.** All cited symbols present in their cited files; no boundary reset found.
