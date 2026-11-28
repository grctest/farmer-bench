# Stage 5 — Domain slices

**Status: PARTIAL.** Some domains still have no first-class slice.
*Evidence: runtime-probed + source-verified.*

`Observation` has `herds`, `apiary`, `ponds`, `storage`, `capacity`, `domains` but no
`machinery`, bees-distinct or `manure` field (`observe.ts:1729-1838`). The seed-1 key
dump confirms no such slices; those domains appear only via `domains`, alerts or separate
`get_*` tools. `lat.md/state-model.md#Active domains` lists all eight real domains.
(committed-artifact + runtime-probed + source-verified.)

Fix: add optional `machinery`, `bees`, `manure` fields to `Observation`, populated in
`buildObservation` from machinery status projections, `state.apiary` and manure alerts,
gated on state presence so standard hashes stay stable. Note `capabilities` now exists,
so absence of a capability row (e.g. bees) is itself observable.
