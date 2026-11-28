# Stage 5 — Moisture gates

Design intent: a moisture-failing delivery must be rejected or repriced at the gate.

**Status: both safety and contract-spec gates are live. (source-verified)**

`settleDueForwardContracts` (`src/farmbench/engine/marketing-contracts.ts:754`) iterates only bushel grain/oilseed lots with a grain-handling profile (`:1062-1071`). A lot above the elevator's severe moisture gate is skipped at `:1074-1081`; those bushels become undelivered shortfall (`:1170-1178`). A lot above the contract's `maxMoisturePct` is counted as `moistureRejectedQuantity` and excused from shortfall at `:1085-1092` — the buyer refused it at the agreed gate.

Lots within spec pay drying/shrink via `elevatorScaleShrink` (`:1093-1123`) and `elevatorDryingFeeCents` (`:1127-1141`); `sellSpotLot` receives the adjusted quantity and fee (`:1146-1157`). The receipt reports `moistureRejectedBu` and `shrinkBu` (`:1352-1362`).

**No finding.** Both gates change delivered quantity and cash.

Live chain: `settleDueForwardContracts` (`:754`) → grain-handling profiles (`:1062`) → `elevatorScaleShrink`/`elevatorDryingFeeCents` (`:1106,1133`) → `sellSpotLot` (`:1146`).
