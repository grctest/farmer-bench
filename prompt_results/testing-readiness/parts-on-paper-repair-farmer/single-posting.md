# Single posting

**Docs:** `lat.md/finance.md#Ledger`, `lat.md/machinery-labor.md#Shop, parts and preventive maintenance`. **Source:** `engine/shop.ts#openRepairJob:233`, `engine/shop.ts#completeRepairJob:330`, `engine/ledger.ts#assertLedgerBalanced:223`. Evidence `S`.

## Intended behaviour

Parts, labour and condition change post once per job; completion must not re-charge or double-apply the condition gain.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Open the job | One part decremented (`shop.ts:276-278`), one balanced cash posting via `pay` (`:314`), machine marked `outOfService` with `workshopJobId` (`:302-313`) `S` | guarded |
| Complete the job | Marks job complete once, applies `repairMachine` once, returns `costCents: 0` (`shop.ts:344-368`) `S` | guarded |
| Complete twice | `ALREADY_CONTAINED` (`shop.ts:339`) `S` | guarded |

## Verdict

**HELD.** No open finding on this path.
