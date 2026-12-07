# Gate 5 — Persistent

Verdict: **Partially verified**.

Infrastructure asset `conditionPct`, `failed`, `dueDay`, `repairCostCents` persist in `extendedSystems.infrastructure.assets` (`src/farmbench/engine/infrastructure-assets.ts:1172-1194`); structure condition/`stormDamagePct`/`cause` persist on `StructureState` (`engine/storage-logistics.ts:54-68`). Loader/attachment wear, hours and fuel persist on `MachineState` (`engine/machinery.ts`).

730-day infrastructure persistence was **not re-probed**; no reset is asserted or refuted.
