# Stage 2 — Watermark read

Is `readWatermarks` the authoritative committed cursor source?

**What works (`source-verified`).** `src/farmbench/persistence/snapshot-storage.ts#readWatermarks` (`:111-126`) reads `posting_watermark, event_watermark` from `run_meta`, defaulting both to 0 when the row is absent. It is the only reader of those columns and is called by `persistLedgerAndEvents` (`:150-152`) to compute the append start offsets.

**What is broken/missing (`source-verified`).** It has exactly one live caller (`persistLedgerAndEvents:150-152`); it is not consulted by `commitSessionPhase`, `commitPhaseImpl` or observation. `readSchemaVersion` has only four callers total (`snapshot-storage.ts:149,163`; `run-store.ts:809,847`), so no read path other than the append loop is cursor-aware. See F1/F3.

**Fix.** Expose through a tool and consult the gate on every snapshot read/commit entry point (see schema-version lens F3/F5). See F1 in `findings-and-fixes.md`.
