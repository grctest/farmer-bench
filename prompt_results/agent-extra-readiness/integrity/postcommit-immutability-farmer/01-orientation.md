# Stage 1 — Orientation

Per `lat.md/persistence-formats.md#Snapshot storage module`, the agent should see committed rows and integrity metadata before mutating.

**What works (`source-verified`).** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`, ~2874 lines) exposes work orders, finance (`cashCents`/`debtCents`/`operatingLineCents`/`navCents`), inventory and capacity. Registered read tools resolve through `src/farmbench/tools/input-schema-fallbacks.ts`, so the persona can act.

**What is broken/missing (`source-verified`).** `Observation` has no row-hash, state-hash or watermark field; no `get_integrity_status` tool is registered in `src/farmbench/tools/registry/**`. `readLedgerRows`/`readEventRows` (`snapshot-storage.ts:267,277`) and `readWatermarks` (`:111`) are store/barrel exports only. The agent cannot see committed rows' digests before acting. Evidence: `observe.ts#buildObservation` field list at `observe.ts:2560-2570`.

**Fix.** Register a read-only tool returning `{schemaVersion, postingWatermark, eventWatermark, stateHash, ledgerEvidenceHashes}` and add an `integrity` block to `Observation`. This is finding F2 in `findings-and-fixes.md`.
