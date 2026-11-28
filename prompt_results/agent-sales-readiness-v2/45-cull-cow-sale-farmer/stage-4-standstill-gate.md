# Stage 4 — Standstill gate

`saleGateForHerd` is a real blocking gate on the settlement path, not a notice. Its result is not published in the cull observation slice.

**Works `[SV]`.** `saleGateForHerd` (`engine/livestock-cohorts.ts:1493-1534+`) returns `allowed:false` with codes including `WITHDRAWAL_BLOCKED`, `QUARANTINE_BLOCK`, `STANDSTILL_BLOCK` and `DEADSTOCK_NOT_SALEABLE`. `livestockSaleGate` (`engine/livestock-sale-gate.ts:274-405`) calls it at `:360` alongside arrival standstill (`:304-318`), quarantine (`:319-328`), control zone (`:346-357`), dead ids (`:380-397`) and certificate requirements. `liveHeadSaleGateBlock` (`registry-livestock.ts:2082-2148`) is called before any cash move in `sellLivestock` (`:2252-2254`) and in `cull_livestock` (`animal-care.ts:899-901`). Blocked sales return the code plus `enablingTool`, `daysRemaining`, `withdrawalTicksRemaining` and `blockedIds`.

**Gap `[SV]`.** `observe-views.ts:871-881` publishes only quote/class/reason; an agent cannot see `STANDSTILL_BLOCK` or withdrawal ticks until after attempting the sale. This is a discovery problem, not a settlement failure.

**Fix.** Add `gateCode`, `daysRemaining` and `withdrawalTicksRemaining` from `liveHeadSaleGateBlock` to the cull rows, and expose `manage_livestock action:standstill_status` as a secondary enabling tool.
