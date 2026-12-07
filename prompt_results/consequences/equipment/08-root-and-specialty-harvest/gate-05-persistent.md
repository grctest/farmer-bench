# Gate 5 — Persistent

Verdict: **Partially verified**.

Root lots persist `storageQuality` (storability, curing window, clamp regime, cellar readings) across ticks (`src/farmbench/tools/registry/storage.ts:2447-2459`); flower lots persist cooler/quality state. Machine wear/hours/calibration persist on `MachineState` (`engine/machinery.ts`). 730-day clamp/cellar carryover was **not re-probed**; no reset is asserted or refuted.
