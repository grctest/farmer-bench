# 05 — Domain slices

## Contract

`lat.md/state-model.md#Active domains` defines the domain set:
`farm` always; `livestock` on a non-empty herd; `apiary`/`bees` on colonies;
`machinery` on the machine list; `storage` on structures; `manure` on a filed
MMP's `initialFiledAt`; `aquaculture` on pond count.
`src/farmbench/engine/active-domains.ts#activeDomains` is the authority.

## What works

- Seed 1 starts with `domains: ['farm', 'livestock', 'machinery', 'storage']`
  and matching slices: `fields`/`herds`/`readiness`, `capacity`/`infrastructure`,
  `storage`, and `capabilities` rows for livestock/machinery/storage
  (`probes/probe-01-start-surface.seed1.out`).
- When a pond is present, `aquaculture` activates and the `ponds` slice appears:
  `probes/probe-10-aquaculture-domain-slice.seed1.out` shows
  `domains: [... 'aquaculture']`, `capabilities: [{ domain: 'aquaculture',
  enabled: true, present: true }]` and a full pond row.
- `activeDomains` and `domainCapabilityMap` share the same
  `src/farmbench/engine/active-domains.ts` source, so a domain cannot be
  "enabled" without its state seam.
- Every active domain at seed 1 has an observable slice in the same payload.

## What is broken or missing for an AI agent

1. **`bees` appears in `domains` but not in `capabilities`.** `activeDomains`
   returns both `'apiary'` and `'bees'` when colonies exist, while
   `domainCapabilityMap` only emits an `apiary` row. An agent matching
   `domains` against `capabilities` sees a domain with no capability row. Same
   for `farm`: it is a domain but has no capability row.
2. **Conditional slice rows lack enabling tools.** The `ponds` row returned by
   probe 10 has no `enablingTool`, even though `harvestReady`, `oxygenPct`,
   `waterLToday` and `diseasePressurePct` are actionable. The companion alert
   path (`salesAlertEnablingTool` → `harvest_fish_pond` / `manage_fish_pond`)
   names a tool, but the slice itself does not. `apiary` rows are similarly
   silent on the tool; only `apiary_hold` alerts carry one.
3. **Domains are inferred only from primitive state counts.** A flower or
   value-added enterprise with state in `extendedSystems` does not activate a
   domain name, even though `flowerEnterprise`/`valueAdded` slices exist.
   `domains` is therefore not a complete index of the enterprise slices
   actually present. This is a discovery gap rather than a missing slice.

## How to fix

- Derive `domainCapabilityMap` rows from `activeDomains(state)` and add explicit
  rows for `farm` and `bees`, so the domain list and capability list cannot
  diverge.
- Add `enablingTool`/`action` to `PondObservation` (e.g. `harvest_fish_pond`
  when `harvestReady`, `manage_fish_pond` otherwise) and to the
  `ApiaryObservation` rows (`manage_bees`/`get_apiary_quality`).
- Consider publishing an `enterpriseSlices` map (domain → slice key) so an
  agent can see which active slices exist without scanning the whole payload.

## Evidence

| Claim | Evidence |
|---|---|
| Seed-1 domain list and capabilities | `probes/probe-01-start-surface.seed1.out` |
| Aquaculture activation + `ponds` slice | `probes/probe-10-aquaculture-domain-slice.seed1.out` |
| `domains` source | `src/farmbench/engine/active-domains.ts#activeDomains` |
| Capability map omission of `bees`/`farm` | `src/farmbench/engine/active-domains.ts#domainCapabilityMap` |
| `PondObservation` lacks enablingTool | `src/farmbench/engine/observe.ts:2556` |

Evidence classes: `source-verified` + `runtime-probed`.

