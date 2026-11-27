# Stage 2 — Housing and siting (feedlot)

Intent: clean pen with correct manure facility; 600-head CFO barn vs 1,000-head non-CFO open lot enforced by live callers.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Facility capacities | source-verified/runtime-probed | `animals.json manure_facilities`: `facility_beef_confinement_barn` (`is_cfo:true`, `design_head_capacity:600`), `facility_beef_open_lot` (`is_cfo:false`, `design_head_capacity:1000`). |
| Live enforcement | source-verified | `registry-livestock-sales.ts:1602-1610` compares `currentHead + head > facility.design_head_capacity` and returns a specific rejection with cap; `manure-management.ts:364-374` derives AU/CFO status; `tools/registry/housing.ts:170,218` exposes capacity/CFO. |
| Pen cap / THI disclosure | source-verified | `HERD_HOUSING_CAPS.feedlot=60`; THI via heat factors and observation; not dispatcher-probed. |

## Works / gaps
Facility capacity is a live buy-path gate with explicit cap in the rejection. No dedicated pre-purchase THI/pen-condition tool found (Medium observability gap).

## Fix / regression
Expose `facilityId`, `isCfo`, `capacityHead`, `thiBand` in observation. +: open lot accepts 800 head; −: confinement barn rejects 700 with `cap:600`.
