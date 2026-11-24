# Stage 1 — Orientation (v4)

**Question:** can the agent see herd forage demand versus leased grazing days before the herd collapses?

**Works now (partial).** `lease_pasture` materializes a pasture field with `forageKgHa:1500` and `pastureAcres` (`src/farmbench/tools/registry/leases.ts:601-629`), and `manage_pasture action=status` exists (`src/farmbench/tools/registry/field-work.ts:1019+`) to report it. `get_herd_status` exposes herd feed state. Probe confirmed an AUM lease creates a real field (`F-002`).

**Still-open (PG-5).** No grazing/paddock/rest/density/grazing-days view in `buildObservation` — `src/farmbench/engine/observe-views.ts` has no such fields (only a `droughtForageFactor` import at `:74`). The agent must call status tools unprompted; no profit lever advertises `manage_pasture`. Source-verified, runtime not re-probed.

**Fix.** Add a `grazing` observation view and a `visibleProfitOpportunities` lever with `tool:'manage_pasture'`; see `findings-and-fixes.md#PG-5`.
