# Stage 6: Per-domain seam matrix

Which real domains have a validator, an opportunity and a night effect.

Legend: Y = present in the audited seam; P = partial/conditional; N = none
found in the audited seam.

| Domain | Validator | Opportunity | Night effect (`runNightAutomations`) |
| --- | --- | --- | --- |
| farm | Y (hub) | Y (`crop`, `plan`, `tax`, ...) | Y (infrastructure/drainage/waste/power) |
| livestock | Y (`assertLivestock`, invariants.ts:150) | Y (`herd`, `dairy`, `poultry`, `wool`, `health`) | P (only via `set_milking` asset rule) |
| apiary | Y (`assertApiaryContracts`, :153) | Y (`bees`, `pollination_contract`) | N |
| bees | Y via apiary | Y (`bees`) | N |
| machinery | Y (`assertMachineInstallSeam`, :123) | Y (`automation`, `bootstrap_machine`) | P (automation assets; wear/breakdown in other Night passes) |
| storage | Y (`assertStorageAssignments`, :158) | Y (`storage`) | Y (`advanceStoragePestsNight`, infrastructure-assets.ts:3288) |
| manure | Y (manure invariants, :187-188) | N | N in this seam |
| aquaculture | Y (invariants-extra.ts:205-229 via :199) | Y (`pond`) | N |

## Source symbols

- `activeDomains`, `domainCapabilityMap` in
  `src/farmbench/engine/active-domains.ts`.
- `assertStateInvariants` in `src/farmbench/engine/state/invariants.ts`.
- `visibleProfitOpportunities` in
  `src/farmbench/engine/profit-opportunities.ts`.
- `runNightAutomations` in `src/farmbench/engine/automation.ts`.

Evidence class: source-verified. Runtime not re-probed.
