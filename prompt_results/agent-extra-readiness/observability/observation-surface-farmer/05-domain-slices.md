# Stage 5 — Domain slices

Persona step: check whether all active domains have an observation slice.

## Source-verified

`Observation` has first-class slices for:
- farm → `fields`, `alerts`, `deadlines`
- livestock → `herds`, `herdCare` (readiness), `reviewBacklog` (delegation)
- apiary → `apiary` (`ApiaryObservation[]`), pollination alerts
- aquaculture → `ponds` (`PondObservation[]`, `observe-views.ts:3098`)
- storage → `storage` (`StorageObservation`), `tmrMixing`
- value-added enterprises → `valueAdded`, `postharvest`, `sales`
- coop → `coop`; info → `info`; machinery → `capacity` + contractor/machinery alerts; manure → alerts via `manureAlerts` (`observe-alerts.ts:170` import)

There is **no** `machinery` array slice (machines are in `get_machinery_status`), no `bees` slice distinct from `apiary`, no `manure` slice, and no `automation` slice in `Observation`. `Observation.domains` lists all active domains (`buildObservation:2441`), so an agent can see that a domain is active but not inspect it from one observation.

## Runtime probe (seed 1)

`Observation.domains: [farm,livestock,machinery,storage]`, `herds` present, `storage` active with structures, `capacity.machineSlots` present, but no `machinery`/`manure`/`automation` top-level slice. Source and probe agree.

## What works / what is broken

- **Works**: every domain that has a dedicated slice is populated only when its state seam exists; no phantom empty arrays at opening.
- **Broken**: three active domains in the seed-1 run (livestock via herds, machinery via capacity, storage via storage) are observable, but apiary/bees and manure would be partially invisible if activated — only `apiary` and alerts cover them.
- **Fix**: add optional `machinery`, `bees` and `manure` slices to `Observation` (stage 2 fix) and populate from `get_machinery_status`/`get_automation_status`/`manureAlerts` helpers so each `domains` entry has a matching inspectable slice.
