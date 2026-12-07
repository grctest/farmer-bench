# Gate 5 — Persistent

Verdict: **Partially verified**.

Forage lots, moisture, quality and combustion loss live in persisted forage state and inventory (`src/farmbench/engine/forage.ts:680-800`); tests carry `orderedYearIndex`/`resultDay` (`:1357`). Implement wear/calibration/hours are persisted on `MachineState` (`engine/machinery.ts`). Machine lay-up is year-scoped (`applyMachineLayUp`, `engine/machinery-system.ts`).

Year-boundary behaviour (730-day cover/weed legacy) was **not re-probed**; source was not traced across the rollover path in this audit. No silent-reset claim is made.
