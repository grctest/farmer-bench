# 04 — Domain growth

**Question:** trace `activeDomains` and `domainCapabilityMap`; do the livestock, bee, machinery
and land domains and capabilities actually appear?

## Contract (lat.md)

- `lat.md/state-model.md#Active domains`: `farm` is always active; livestock activates on a
  non-empty herd, apiary and `bees` on colonies, machinery on the machine list, storage on
  structures, manure on a filed MMP's `initialFiledAt`, aquaculture on pond count. Land is not an
  optional enterprise domain in the state model.

## Live caller chain

- `activeDomains` (`src/farmbench/engine/active-domains.ts:11`) is called from
  `buildObservation` (`observe.ts:6029`) → `get_observation`, from the dispatcher prerequisite
  gate (`dispatcher.ts:1314` via `hasDomain`, `:1309`), and from `enterpriseCapabilityReport`
  (`active-domains.ts:128`).
- `domainCapabilityMap` (`active-domains.ts:49`) is called from `buildObservation`
  (`observe.ts:6030`), `observe-alerts.ts:2142`, `enterpriseCapabilityReport`
  (`active-domains.ts:128`) and `assertDomainCapabilities` (`active-domains.ts:156`).
- `assertDomainCapabilities` is called at run creation/restore and at validated phase ends
  (`facade.ts:223,283,338,388`).

## What works (runtime-probed, seed `"1"`)

| Domain | Pre-pivot | Post-pivot |
|---|---|---|
| `farm` | active | active |
| `livestock` | active (opening herd `H-001`) | active (herds `H-001`, `H-002`) |
| `apiary` | inactive | **active** |
| `bees` | absent | **active** |
| `machinery` | active (10 opening machines) | active (11 machines) |
| `storage` | active (6 structures) | active |
| `manure` | inactive | inactive |
| `aquaculture` | inactive | inactive |
| `land` | not a domain | not a domain |

- `domainCapabilityMap` flips `apiary` to `enabled: true, present: true` after
  `manage_bees establish`.
- `enterpriseCapabilityReport` lists `bees` as `active: true, present: true`.
- `assertDomainCapabilities` returns without throwing post-pivot.

## What is broken or missing for an AI agent

- **F1 (medium): `capabilities` has no `bees` row.** The agent-visible `get_observation`
  `capabilities` array is produced from `domainCapabilityMap`, which enumerates only
  livestock/apiary/machinery/storage/manure/aquaculture/extendedSystems. `domains` shows `bees`
  but `capabilities` does not; `enterpriseCapabilityReport` (which does include `bees`) is used
  only by the HTTP session view.
- **F2 (low): no `land` domain exists**, so a pivot via `buy_land` grows no active domain. The
  parcel is core state: `state.land.parcels` tenure flips to `owned`, but neither `activeDomains`
  nor `domainCapabilityMap` gains a land entry.
- **Observation:** livestock and machinery were already active at the opening, so the opening
  `buy_livestock`/`buy_machine` calls extend state without changing `domains`. Domain growth for
  this lens is therefore carried by the bee enterprise only.

## How to fix

- Add a `bees` capability row to `domainCapabilityMap` (or switch `buildObservation` to
  `enterpriseCapabilityReport`), keyed off `state.apiary`.
- If land should behave like an enterprise, add an activation rule (e.g. any owned parcel) and a
  capability row; otherwise document in `lat.md/state-model.md#Active domains` that land is core
  state with no activation domain.

## Evidence

- `source-verified`: `active-domains.ts:11,49,123,155`; `observe.ts:6029-6030`;
  `observe-alerts.ts:2142`; `dispatcher.ts:1309-1314`; `facade.ts:223,283,338,388`.
- `runtime-probed`: `/tmp/probe-pivot-full.seed1.ts` (seed `"1"`), outputs in
  [verification.md](verification.md).

