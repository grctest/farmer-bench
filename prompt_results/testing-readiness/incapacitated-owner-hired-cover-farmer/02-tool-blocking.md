# 02 — Owner-only tool blocking

**Docs:** `lat.md/scheduler.md#Supervisor hierarchy and capacity`, `lat.md/tool-catalog.md#Labor tools`. **Source:** `engine/owner-exposure.ts:137-166`, `runner/dispatcher.ts:1089-1123`. Evidence `S`,`R`.

## Mechanism

`OWNER_CAPABILITY_TOOLS` (`owner-exposure.ts:137-143`) maps `bin_entry→bin_entry`, `spray_field→chemical_handling`, `harvest_field→heavy_machinery`, `manage_livestock→livestock_handling`. `requiredOwnerCapability` (`:163-166`) is the single lookup used by `invokeToolCore` (`dispatcher.ts:1089`). When the injury seam's `blockedCapabilities` includes the required capability, the dispatcher rejects with `OWNER_CAPABILITY_BLOCKED`, `alternatives`, and `expectedRecoveryDay` (`:1107-1122`).

## Runtime probe (`R`)

```
requiredOwnerCapability('spray_field')   = chemical_handling
requiredOwnerCapability('harvest_field') = heavy_machinery
capability-map size = 4
```

## Verdict

**HELD.** Guard present and deterministic. Finding F-1 is citation drift: the prompt places `OWNER_CAPABILITY_TOOLS` in `runner/dispatcher.ts`, but it is defined in `engine/owner-exposure.ts`. No functional gap.
