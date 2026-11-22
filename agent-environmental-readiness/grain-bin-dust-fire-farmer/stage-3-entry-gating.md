# Stage 3 — Entry gating

The safety gate must actually block unsafe bin entries **and** log them. The dedicated `bin_entry` tool does both, including a safety incident and an immutable entry record, and the dispatcher adds an owner-capability gate. But a second, duplicate path under `manage_storage` enforces the same boolean gate without any recording or consequence, so an agent can obtain a clean "allowed" result while bypassing the whole safety ledger.

## What works

- `binEntryAllowed` (`drying.ts:434-448`) denies when `oxygenPct < 19.5`, the grain is crusted/bridged, no safety harness is used, or no standby observer is present, returning `{ allowed, reasons }`. The `bin_entry` tool calls it at `registry/operations.ts:473-478` and returns code `ENTRY_DENIED` with the reasons when blocked (`:489-509`). [[lat.md/environmental-systems#Worker safety]]
- **Denied entries are recorded twice over.** The denied branch calls `recordSafetyIncident` (`operations.ts:490-493`, engine `safety.ts#recordSafetyIncident`) and then `recordBinEntry(..., allowed:false, ...)` (`:494-503`), which persists a bounded `BinEntryState` with the risk index and reasons (`bin-entry.ts:49-86`). The invariant hub validates the seam via `assertBinEntryState` (`state/invariants.ts:13,148`).
- **Allowed entries are recorded too.** The success branch calls `recordBinEntry(..., allowed:true, ...)` (`operations.ts:510-519`), so both outcomes are auditable; the entry id is sequence-numbered per day (`bin-entry.ts:63-79`) and `MAX_BIN_ENTRIES = 40` bounds retention (`:27,84`).
- **Dispatcher-level gating is real.** `bin_entry` is mapped to `confined_space` in `OWNER_EXPOSURE_TOOL_KINDS` (`runner/dispatcher.ts:154-159`); when the owner's `blockedCapabilities` contains it, `invokeTool` returns `OWNER_CAPABILITY_BLOCKED` with recovery/hiring alternatives (`dispatcher.ts:1024-1050`), corroborated by `tests/unit/engine/deferred-wiring.test.ts:154-167`.
- **The schema is enabling.** `tools.bin_entry` in `input-schema-fallbacks.json` enumerates `oxygenPct`, `crustedGrain`, `harnessUsed`, `standbyObserver`, `grainTemperatureC` and `lotId`; `fallbackArgKeysFor` (`input-schema-fallbacks.ts:240-247`) merges the common keys, so a native tool caller can supply every gate argument. [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **Duplicate gate-only path with no consequence.** `manage_storage action=enter_bin` (`registry/storage.ts:386-424`) calls the *same* `binEntryAllowed` (`:403`) but takes no `lotId`, computes no `binDustFireRisk`, never calls `recordBinEntry`, never posts a safety incident, and returns a bare `{ allowed:true }` (`:415-423`). An agent that reads the tool descriptions can choose this path and enter a high-risk bin with zero recorded consequence — the core safety ledger is bypassable. It is also inconsistent on bad input: missing `harnessUsed`/`standbyObserver` throws `RangeError` (`storage.ts:397-402`, a harness fault) whereas `bin_entry` defaults them to `false` and returns a domain `ENTRY_DENIED`.
- **Two owner-exposure records per successful call.** The `bin_entry` tool calls `resolveOwnerExposure` with id `EXPOSURE-BIN-<lotId>-<day>` (`operations.ts:520-529`), and the dispatcher's post-call choke adds another with id `EXPOSURE-bin_entry-<year>-<day>` (`dispatcher.ts:1370-1377`). `appendOwnerExposure` deduplicates only by exact id (`owner-exposure.ts:53-76`), so both survive and each contributes `GUARDED_RISK = 0.1` to `ownerExposureHazard` (`:103-133`) — a double-counted confined-space hazard from one action.
- **Gate inputs are caller-asserted, not world-derived.** `oxygenPct`, `crustedGrain`, `harnessUsed` and `standbyObserver` are all supplied by the agent (`operations.ts:462-465`; `storage.ts:387-390`). There is no bin sensor, PPE-equipment, or crew-presence state behind them; the gate is a honesty check, not a simulated measurement. [[lat.md/environmental-systems#Worker safety]]
- **Test/implementation mismatch.** `tests/unit/runner/safety-succession-tools.test.ts:10-38` calls `bin_entry` without a `lotId` yet expects `ENTRY_DENIED` / `OK`; the implementation validates the lot first and would return `UNKNOWN_LOT` (`operations.ts:479-483`). Runtime was unavailable to confirm, but the source assertions and handler disagree.

## How to fix

1. Delete the `enter_bin` branch from `manage_storage` (`registry/storage.ts:386-424`) or make it delegate to the `bin_entry` handler so there is exactly one consequence-bearing entry path; route the `ELEVATOR_REJECTED`-style schema keys to `bin_entry` in the tool catalog.
2. Remove the tool-level `resolveOwnerExposure` call in `operations.ts:520-529` and let the dispatcher choke be the single writer, or unify both on one id scheme (`EXPOSURE-bin_entry-<year>-<day>`) so `appendOwnerExposure` deduplicates correctly.
3. Derive gate inputs from state — a bin-atmosphere/oxygen seam, a `crustedGrain` flag set by storage-logistics, the `buyPPE`/harness seam and an employed standby worker — and keep caller overrides only as explicit, logged attestations.
4. Update `safety-succession-tools.test.ts:10-38` to pass a real seeded lot id, and add a dispatcher test asserting exactly one owner-exposure event per `bin_entry` call.

## Evidence

Source-verified: `drying.ts:434-448`; `operations.ts:462-465,473-478,489-519,520-529`; `registry/storage.ts:386-424`; `bin-entry.ts:49-86`; `state/invariants.ts:13,148`; `runner/dispatcher.ts:154-159,1024-1050,1370-1377`; `owner-exposure.ts:53-76,103-133`; `registry.ts:152,492-495`; `input-schema-fallbacks.json` (`tools.bin_entry`); `tests/unit/engine/deferred-wiring.test.ts:154-167`; `tests/unit/runner/safety-succession-tools.test.ts:10-38`. Runtime probe unavailable (environment EIO), see folder README.
