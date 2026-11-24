# Stage 1 — Orientation (v4)

**Works.** `get_fish_pond_status` is registered (light probe: `true`) and publishes full grow-out state/economics (`src/farmbench/tools/registry/crop-animal-expansion.ts:504-532`). Observation exposes a `ponds` view (`src/farmbench/engine/observe.ts:253`) and pond alerts; a pond profit lever exists (`src/farmbench/engine/profit-opportunities.ts`); the opportunity slice widened to 8 with a reserved persona slot (`observe.ts:10-29`). `aquaculture` becomes an active domain once a pond exists (`src/farmbench/engine/active-domains.ts:31-32`).

**Still-open.** `get_enterprise_status` still returns only diversified/energy/decommission/offerings with no aquaculture field (`src/farmbench/tools/registry/diversification.ts:337-365`) — F2. The pond lever is the only reliable discovery path. Source-verified, runtime not re-probed.

**Fix.** Add an `aquaculture` field plus published economics to `get_enterprise_status`.
