# Stage 6 — Emergencies (seasonal hiring, v4)

The covered/uncovered emergency paths are functional but still manual-only.

**Works.** `set_labour_reserve` and `resolveNightEmergency` post real overtime ledger lines and draw down the bond; `resolveNightEmergency` (`src/farmbench/engine/labour-management.ts:155-162`) is invoked from `src/farmbench/tools/registry/labor.ts:1107` with urgency premium when the owner is unavailable.

**Still broken (SH-8).** `resolveNightEmergency` has no Night-pass caller; no automatic hazard draws the reserve. The agent must call the tool explicitly. **Fix.** Add a seeded Night hazard pass that calls the resolver against `state.labourReserve`, or document the tools as manual-only in `lat.md/machinery-labor.md`. Source-verified, runtime not re-probed.
