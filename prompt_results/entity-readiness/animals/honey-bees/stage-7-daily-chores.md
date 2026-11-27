# Stage 7 — Daily chores: best and worst

Verdict: **Partially functional** (Exposed ✓, Reachable ✓, Executed partial — HB-04, Effective ✓, Observable ✓, Settled ✓, Repeatable ✓). Findings: HB-04 (no scheduler capacity binding), HB-12 (water argument), HB-02 (split chore readiness).

## Public tool/action and exact schema

All chores are `manage_bees` actions, one registration (`tools/livestock/apiary.ts:41-53`), generated closed schema:
- `inspect` (colonyId), `place` (site, standPlanId, distanceToBloomKm), `feed` (colonyId, lotId, quantityKg), `water` (colonyId, quantityL), `treat` (colonyId, lotId, force), `requeen` (colonyId, lotId), `split` (colonyId, lotId), `reposition` (site, distanceKm, nightMove), `harvest`, `clean_storage`, `grade`, `forage`, `standing`, plus contract actions `offers`/`accept_contract`/`inspect_contracts`.
- Action dispatch order is in `manageBees` (`tools/livestock/registry-livestock-bees.ts:53-118`); upkeep and `plan_move` are routed before the action table (`:82-87`).

## Registration and availability predicate

No `available` predicate on `manage_bees`; the handler gates each action by colony existence/liveness, inventory, catalog supply and cash. Chore rejection codes include `UNKNOWN_ID`, `VALIDATION_ERROR`, `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`, `LABEL_VIOLATION`, `CAPACITY_EXCEEDED`, all of which are registered tool codes (`tool-codes.ts`), and rejection returns the original state unchanged (non-destructive).

## Handler

`manageBeesFeed` (`registry-livestock-bees-actions.ts:237-372`), `manageBeesWater` (`:374-405`), `manageBeesTreat` (`:408-673`), `manageBeesRequeue` (`:675-806`), `manageBeesSplit` (`:808-1040`), `manageBeesReposition` (`:1042-1167`), `manageBeesCleanStorage` (`:1293-1359`) and `harvestApiaryHoney` (`registry-apiary-harvest.ts:54-402`) mutate state synchronously and post balanced ledger entries (feed `:345-357`, treat `:603-638`, requeen `:778-794`, split `:1010-1026`, reposition `:1092-1104`, extraction `:1247-1256`, clean-store `:1327-1345`).

**HB-04:** none of these handlers creates a `WorkOrder` or calls `capacityResourcesForState`; labour is charged as a wage/expense but does not consume the scheduler's crew slots. This matches the documented caveat in `lat.md/scheduler.md:11` ("Feeding, watering and herd-work tools still mutate herd state directly rather than creating a work order"), and `CARE_TASK_SPECS` (`engine/care.ts:48`) contains no bee/hive task. There is no predator-hive seam (`engine/predation.ts#predationRisk` has no apiary reference).

## Engine mutation

Every chore writes `FarmState.apiary` colony fields (stores, health, queen status, placement, grade/hold), decrements inventory lots where applicable, and refreshes `finance.cashCents` for cash-paid chores via `accountBalanceCents`. The apiary tick (`createApiarySystem`) then consumes persisted truth on subsequent phases.

## Scheduler / Night caller

Chores are immediate, not scheduled; Night does not re-run them. The apiary tick runs regardless (`systems.ts:187-189`), so a paid chore's effect is visible from the next tick.

## Persisted state and invariants

Persisted fields and bounds as in stages 2–6; each handler returns a new state object, and `runTick`'s invariant check (`tick.ts:102-104`) plus persistence revalidation keep the seams bounded.

## Observation / alert

`apiaryAlerts` enumerates due work (treat, requeen, feed, water, split, clean storage, move) with enabling tools (`bees.ts:618-725`); `get_apiary_quality` and `get_bee_treatment_guard` expose preconditions; chores echo applied costs and resulting stored state. A blocked chore returns a specific rejection and can be retried after satisfying the named prerequisite (e.g. harvest supers before `treat`, `notify_pollinators` before bloom spray).

## Ledger / NAV settlement

Wages/supplies post once per successful call; idempotency at `runner/dispatcher.ts:774-819` keys on tool name, canonical args, phase and day, so a replayed `callId`/identical call does not double-charge. Rejections post nothing.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | All chore actions admitted by the generated closed schema | source-verified |
| Reachable | Pass | Per-action inventory/cash/catalog gates with explicit enabling tools | source-verified |
| Executed | Partial | Real state mutation and ledger posting, but no work-order capacity binding (HB-04) | source-verified |
| Effective | Pass | Chores change persisted stores/health/queen/placement/grade | source-verified |
| Observable + recoverable | Pass | Alerts + guard tools + non-destructive rejections | source-verified |
| Settled + durable | Pass | Balanced one-shot postings, idempotent dispatch | source-verified |
| Repeatable + economical | Pass | Repeated cycles work; wage costs are state-derived/calibrated, not caller price | source-verified |

## Findings

HB-04 (Medium), HB-12 (Low), HB-02 (High, shared). See `findings-and-fixes.md`.
