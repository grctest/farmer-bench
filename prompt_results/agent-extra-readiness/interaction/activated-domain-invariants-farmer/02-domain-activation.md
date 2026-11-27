# Stage 2 — Domain activation

Persona step: activate real optional domains through concrete tools and confirm they appear in `activeDomains` and observations.

## Source-verified

`src/farmbench/engine/active-domains.ts#activeDomains:11-35` derives domains purely from state presence:
- `farm` always;
- `livestock` from `state.livestock.length > 0` (`buy_livestock` → `tools/livestock/registry-livestock-sales.ts#buyLivestock`);
- `apiary` + `bees` from `state.apiary.length > 0` (`manage_bees establish` → `tools/livestock/registry-livestock-bees.ts` establish branch);
- `machinery` from `state.machinery.machines.length > 0` (`buy_machine` → `tools/registry/machinery.ts:864`);
- `storage` from `state.structures.length > 0` (facility/grain-bin purchases);
- `manure` from `extendedSystems.compliance.manureManagementPlan.initialFiledAt` (filing tool);
- `aquaculture` from `extendedSystems.aquaculture.ponds.length > 0` (pond tool).

`assertDomainCapabilities` (110–118) fails when a domain is enabled without its proving seam; live callers: `facade.ts:187,247,308`.

## Runtime probe (seed 1)

Pivot probe (documented in `../multi-enterprise-pivot-farmer/08-evidence-and-settlement.md`): `buy_livestock` and `manage_bees establish` and `buy_machine` succeeded; `activeDomains` moved from `[farm,livestock,machinery,storage]` to `[farm,livestock,apiary,bees,machinery,storage]`; `get_observation.domains` matched. Manure and aquaculture were not activated in that probe — their activation paths are **source-verified only**.

## What works / what is broken

- **Works**: concrete purchases/filings genuinely activate domains and observations reflect them.
- **Broken**: `domainCapabilityMap` has no `bees` or `farm` row, so the bee domain has no capability entry to validate; there is also no generic "activate domain" tool (by design — the persona must use concrete tools).
- **Fix**: add `bees` and `farm` capability rows in `active-domains.ts#domainCapabilityMap`; keep `hasDomain` delegating to `activeDomains`.
