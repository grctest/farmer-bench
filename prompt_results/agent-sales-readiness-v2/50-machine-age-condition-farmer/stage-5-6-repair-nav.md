# Stages 5-6 - Repair effect and NAV aggregation

## Stage 5 - Repair effect
Does a repair improve condition and condition-scaled resale value in live state?

| Gate | Evidence | Class |
|---|---|---|
| Repair writes condition | `repairMachine` → `withRecomputedResale(machine, condition+gain)` (`machinery.ts:448-457`) | source-verified |
| Resale recomputed | `withRecomputedResale` stamps condition and `resaleValueCents = realisticResaleValueCents(...)` (`machinery.ts:541-554`) | source-verified |
| Tool persists it | `machinery-repair.ts:303-321` writes the repaired machine back into `state.machinery.machines` | source-verified |
| Cash charged | `repairs` debit / `cash` credit (`machinery-repair.ts:346-372`) | source-verified |
| Uplift reported | `valueGainCents: repairValueGainCents(...)`, `netNavCents: repairNetNavCents(...)` (`machinery-repair.ts:386-391`) | source-verified |
| Gain uses NAV basis | `repairValueGainCents` = `realisticResaleValueCents` delta (`machinery.ts:1066-1079`) | source-verified |

**Result: fully functional.** Repair raises condition and the condition-scaled
resale value that NAV reads. Because the gain helper uses the same haircut/wear
basis as NAV, the reported gain is honest.

Caveat (finding AC-1): `repairMachine` calls `withRecomputedResale` without an
`asOf` clock, so it takes the hours-proxy age branch even when a calendar
acquisition date exists; later reads at `state.clock` use calendar age.

## Stage 6 - NAV aggregation
Trace `collectRawSums`; does the repaired machine value enter the machinery
bucket?

| Gate | Evidence | Class |
|---|---|---|
| Machinery bucket | `state.machinery.machines.reduce((t,m) => t + m.resaleValueCents, 0)` (`scoring.ts:574-577`) | source-verified |
| Uses condition-scaled value | yes, `resaleValueCents` is rewritten on every condition write (`machinery.ts:541-554`) | source-verified |
| Uses purchase cost? | **No** | source-verified |
| Haircut applied | `assembleNav` applies the machinery haircut (`scoring.ts:681`) | source-verified |

**Result: fully functional.** The suspected seam does not exist: repairs
compound NAV through `resaleValueCents`. The 25% used-sale haircut and hours/age
wear mean the NAV uplift is smaller than the raw condition gain, which is
consistent with the sale quote (same basis).
