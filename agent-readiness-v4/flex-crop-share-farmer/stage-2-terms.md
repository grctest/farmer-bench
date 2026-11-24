# Stage 2 — Terms (v4)

**Works now.** Fixed, flex and 50/50 crop-share terms are all signable through `create_lease` (`src/farmbench/tools/registry/leases.ts:90-188`), with `structure` validated against `LEASE_STRUCTURES` (`:133-141`). The shared engine math lives in `flexLeaseRentWithTriggerCents` (`src/farmbench/engine/parcel-transfers.ts:102-127`), `cropShareFiftyFiftyCents` (`:129-168`) and `leaseStructureSettlement` (`lease-engine.ts`).

**Fixed since v3 (F3).** Trigger-flex is now reachable: `settle_crop_share` declares a native schema with `triggerCents`/`bonusSharePct` (`leases.ts:668-701`; native schema wins at `src/farmbench/tools/registry.ts:378-397`) and consumes them into the settlement (`:732-756`). Probe confirmed the arguments are no longer rejected as "additional properties". Cycle-flex remains available via `commodityCycleIndex`/`flexSharePct`.

**Residual.** The minified fallback JSON still omits the trigger keys (harmless for this tool but inconsistent). Source-verified + probe-confirmed.

**Fix.** None required; optionally regenerate fallback schemas.
