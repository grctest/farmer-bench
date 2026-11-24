# Stage 1 — Orientation (v4)

**Intended behavior (lat.md).** The agent should see movement history, certificate state and standstill clocks before acting (`lat.md/livestock-systems.md#Movement, processing, and reportables`).

**Works now.** `get_livestock_movements` is provider-visible and paginates; `get_herd_status` exposes a `standstill` object (`active`, `pathogen`, `daysRemaining`, `reportable`, `movementBlocked`) via `standstillStatus` (`src/farmbench/tools/registry/foundation.ts:53,257`), plus `movements` count and `certifications`. Exported schemas now include the movement/certificate argument vocabulary (`certificateId`, `toPremisesId`, `pathogen`, `unreported`, `standstillDays`); the `manage_livestock` description enumerates the movement actions (`src/farmbench/tools/livestock/livestock.ts:17`).

**Broken / missing.** The `standstill` field reflects reportable-disease orders, not the arrival clock (MVC-6). Certificates, movement counts and a sale-block flag are absent from `buildObservation`'s herd/care projections (`src/farmbench/engine/observe.ts:313-323`). The provider cheat sheet remains terse (`src/farmbench/providers/prompt.ts:143`).

**Exact fixes.** Add standstill/certificate/movement fields to `HerdCareObservation` and an alert naming `get_livestock_movements`; extend the prompt cheat-sheet argument list.
