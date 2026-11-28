# Stage 3 — Hour conflict

Does a request beyond the owner's available hours get refused rather than silently accepted?

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income`: owner-hour conflicts produce `CAPACITY_EXCEEDED`.

## Source-verified

- `src/farmbench/engine/ancillary-income.ts#ownerHourConflict:88-95` returns `offFarmHours > ownerHoursAvailable`. **[source-verified]**
- Live gate: `tools/registry/finance.ts#record_ancillary_income:2104-2116` computes `ownerHoursAvailable = ownerAvailable ? 12 : 0`, takes `ownerHours` from the call (default `units + offFarmHours`) and returns `CAPACITY_EXCEEDED` when conflicted. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

`ownerHourConflict(0,0) → false`; `ownerHourConflict(13,12) → true`. The boolean is applied live, but an explicit `ownerHours: 0` slips past the zero-hour gate (F3).
