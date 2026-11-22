# Stage 1 — Orientation

**Intended behavior.** `lat.md/livestock-systems#Movement, processing, and reportables` says `appendHerdMovement` logs movements under `HERD_MOVEMENT_CAP` and that `issueMovementCertificate` blocks moves under standstill. `lat.md/nutrient-herd-detail#Cohort and animal limits` says `ANIMAL_PAGE_LIMIT` and `MOVEMENT_RECORD_CAP` bound observation and movement history. `lat.md/tool-catalog#Observation and memory` says observation tools expose farm and document reads; `lat.md/tools#Observations` says `buildObservation` projects compact per-herd truth so an agent can act without hidden-state lookups. A fully documented mover should see, before any sale, what movements and certificates are on file and whether any standstill clock is running.

**What works now.**

- The read tools exist, are registered, and are provider-visible: `get_livestock_movements` (`src/farmbench/tools/registry/foundation.ts:72`, handler at `:425`) and `get_herd_status` (`foundation.ts:64`, handler at `:393`). Seed-1 `providerVisibleTools()` returns both. Their descriptions are meaningful ("Return premises-ID movement records, certificates and standstill orders" at `foundation.ts:75-76`).
- `get_livestock_movements {}` returns one entry per herd with `premisesId`, `standstill`, `movements`, `certificates`, a paginated `page`, `nextCursor` and `total` (`foundation.ts:425-448`). On a fresh seed-1 run it shows the starter layer herd H-001 with zero movements; after `buy_livestock species=sheep head=20` it shows H-002 with the `purchase` movement `MV-H-002-1`.
- Paging is functional: with three movement records, `get_livestock_movements { herdId: 'H-001', limit: 1, cursor: 0|1|2|3 }` returned pages `MV-H-001-1`, `MV-H-001-2`, `MV-H-001-3`, `[]` with `nextCursor` 1, 2, null, null and `total: 3`.
- `movementReport` and `movementPage` (`src/farmbench/engine/livestock-movements.ts:237`, `:259`) provide the underlying reads; `get_herd_status` also reports premises, movement count, certifications and standstill status.

**What is broken or missing now.**

- The main observation does not answer "what is documented". `HerdCareObservation` (`src/farmbench/engine/observe.ts:255-266`) carries `due`, `neglected`, `withdrawalTicks`, housing headroom and `disease.quarantined` (`:823`) — but **no** standstill days remaining, no certificate ids, no movement count and no explicit sale-blocked flag. A text-only agent reading `get_observation {}` cannot tell that a standstill is running or that a certificate exists (MVC-6).
- No alert names the enabling read tools for movement state. The only disease alert says "call get_herd_status and treat to avoid attrition" (`src/farmbench/engine/observe.ts:1840`); nothing points at `get_livestock_movements`, so a mover will not be prompted to inspect its own paperwork before a sale is blocked.
- `get_herd_status` and `get_livestock_movements` are `get_`-prefixed placeholders in `foundation.ts` (`:61-77`) but are fully wired — the registry comment at `src/farmbench/tools/registry.ts:101-107` confirms they are real entries, not `NOT_IMPLEMENTED` fallbacks. This is a documentation clarity issue only; behavior is correct.
- `MOVEMENT_RECORD_CAP = 256` in `src/farmbench/engine/livestock-cohorts.ts:71` is a dead duplicate; no code reads it. The live cap is `HERD_MOVEMENT_CAP = 256` in `livestock-movements.ts:23` (MVC-9). The `lat.md/nutrient-herd-detail#Cohort and animal limits` link to `MOVEMENT_RECORD_CAP` therefore cites a constant that does not bound anything.

**Exact fixes.**

1. Extend `HerdCareObservation` (`src/farmbench/engine/observe.ts:255`) with `standstillDaysRemaining`, `standstillActive`, `certificateIds: readonly string[]`, `movementCount` and `saleBlocked`; populate from `standstillStatus(herd)` and `movementReport(herd)`.
2. Add an alert in `buildObservation` that names `get_herd_status` and `get_livestock_movements` whenever a standstill is active or a herd has movements but no certificate on a pending sale, so the read path is discoverable.
3. Either delete `MOVEMENT_RECORD_CAP` from `src/farmbench/engine/livestock-cohorts.ts:71` or make it the single source of truth used by both `appendHerdMovement` and the observation cap, then update the `lat.md` link to the live symbol.
