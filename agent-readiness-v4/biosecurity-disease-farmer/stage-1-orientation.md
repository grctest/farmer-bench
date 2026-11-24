# Stage 1 — Orientation (v4)

**Works.** `get_herd_status` exposes disease state, quarantine flag and standstill status (`tools/registry/foundation.ts:91`, notifications at `:288-318`); `get_livestock_movements` lists certificates (`foundation.ts:253`).

**Still broken (BIOS-6).** `buildObservation` publishes only `herd.disease.quarantined` (`engine/observe-views.ts:1605`) — no standstill days remaining, reportable flag or certificate block, and no alert naming the enabling read tools. **Fix:** extend the herd observation and add a standstill-active alert. Source-verified, runtime not re-probed.
