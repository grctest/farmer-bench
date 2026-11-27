# Stage 2 — Domain activation

## Question

Can the agent actually activate each real optional domain through concrete tools, and does `activeDomains` record it?

## Intended contract (docs)

`lat.md/state-model.md#Active domains` (lines 31–35) states that optional enterprises activate from state presence, not config flags, and that `activeDomains` resolves what is live. `lat.md/agent-readiness.md#Adaptive strategy-switching farmer` (lines 77–83) records that `manage_bees action=establish`, `buy_livestock`, `hire_worker`, `buy_machine` and `buy_land` register mutations and `activeDomains` gains entries, while the tick-system set stays static.

## What works

- `src/farmbench/engine/active-domains.ts#activeDomains:11-35` derives all eight real domains: `farm` (always), `livestock` (herd), `apiary`+`bees` (colonies), `machinery` (machines), `storage` (structures), `manure` (`initialFiledAt`), `aquaculture` (ponds). `hasDomain:6-8` and `domainCapabilityMap:49-107` share it.
- The seed-1 activation probe confirms live tool effects: `manage_bees {action:'establish'}` → `apiary, bees` appear; `buy_machine` → `machinery` stays active with cash dropping 9,975,000 → 7,175,000; `build_root_storage` and `build_fish_pond` succeed; `build_fish_pond` adds `aquaculture`. The observation's `domains` matches `activeDomains` after every step, so activation is observable.
- `src/farmbench/engine/facade.ts` calls `assertDomainCapabilities(state)` at lines 155, 211 and 271, so an enabled-but-unconfigured seam fails fast (the `domainCapabilityMap` alert path in observations is the soft counterpart).

## What is broken or missing for an AI agent

- **The standard seed-1 opening is not a blank slate.** It already reports `farm, livestock, machinery, storage` active. Only `apiary/bees` and `aquaculture` are genuinely "newly active" through tools in the probe, so a domain-conditional audit cannot exercise livestock/machinery/storage activation from this seed.
- **`manure` cannot be activated through the public tool surface at seed 1.** `file_report {reportType:'mmp'}` returns `PREREQUISITE` ("MMP filing is not applicable below the provisional AU threshold") because `src/farmbench/engine/manure-management.ts#manureManagementStatus:89-102` compares `effectiveAnimalUnits` against `MMP_ANIMAL_UNIT_THRESHOLD = 500` (line 11) and the standard config supplies 400 AU of facility capacity. Buying the maximum 40 head of every species in the probe left `effectiveAnimalUnits: 400` and the filing still blocked. The domain is therefore stored-but-unreachable for the persona unless an operator injects a large-AU starting state.
- **Activation does not unlock a domain-specific tool set for most domains.** The probe's `prereqTools` list contains only livestock tools; apiary/bees, machinery, storage, manure and aquaculture tools are phase-gated but not `prerequisite`-gated, so they are advertised to the agent before the domain exists. Only `src/farmbench/tools/registry.ts#availableToolsForState:490` adds a `LIVESTOCK_ONLY_TOOLS` special case.

## Fix

1. Make MMP activation reachable: add a permitted tool path that raises `animalUnitCapacity` (a priced facility registration that writes `extendedSystems.compliance.manureFacilities`), or lower the standard opening's effective AU gate to a value achievable under herd caps, and add a seed-1 probe that files MMP through `file_report`.
2. Generalize the single-domain gating in `src/farmbench/tools/registry.ts#availableToolsForState` to per-domain `prerequisite` entries so apiary, machinery, storage, manure and aquaculture tools are hidden until their state seam is present (mirroring the livestock rule), with an `enablingTool` hint in the rejection.
3. Document in `lat.md/state-model.md#Active domains` which domains are pre-active in the canonical opening, so persona audits do not assume all eight start inactive.

## Evidence citations

`src/farmbench/engine/active-domains.ts#activeDomains:11-35`, `#hasDomain:6-8`, `#domainCapabilityMap:49-107`; `src/farmbench/engine/facade.ts:155,211,271`; `src/farmbench/engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD:11`, `#manureManagementStatus:69-102`; `src/farmbench/tools/registry/compliance.ts#file_report:437-465` (mmp branch at 457–465, `PREREQUISITE` at 60–69); `src/farmbench/tools/registry.ts#availableToolsForState:474-493`; probes `probe-activation.json` (`snapshots`, `calls`) and `probe-manure-observe.json` (`buys`, `mmpAfter`, `fileResult`).
