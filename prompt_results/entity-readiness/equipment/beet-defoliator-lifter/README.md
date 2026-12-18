# The beet defoliator + lifter set (`beet_defoliator_lifter`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Concise finding |
|---|---|
| Technical support | 11 of 13 stages are source-wired end to end (catalog, acquisition, scope gate, conditions, wear/service/breakdown, repair, lay-up/cold start, grading/clamp, resale/auction, failure/recovery). Two stages are partial: settings/calibration (no defoliator-height/lifter-depth/cleaner settings; a `combine` stamp is written but never consumed by a specialist) and crop/enterprise interaction (the co-op "contract-only" gate is a 0.8 fallback, and the pre-lift full-clamp preflight is bushel-only). Defoliation is not a bookable work order. |
| Economic viability | Not established. This is a source-only audit; no fixed-seed dispatcher run was executed. Source arithmetic shows a used unit bought for 4,462,500¢ is minted at ≈1,848,750¢ NAV, and the 42-day lead is the longest in the catalog. Neither a scripted reference nor one seed proves set profitability. |

One machine entity: `beet_defoliator_lifter`, specialist T3 tractor-drawn harvester, sole operation `harvest`, crop scope `[sugar_beet]`, 200 hp required, 3 m, 2.5 ac/h, 42-day lead, absent from the opening fleet. Tractor, operator, fuel, field, clamp and co-op buyer are in scope only as lifting depends on them.

## Persona and evidence frame

| Item | Recorded value |
|---|---|
| Seed | `beet-lifter-audit-7` (fixed, recorded; **not** seed 1 and not the scripted reference seed) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts` members) |
| Opening scenario | `standard` (`src/farmbench/engine/state/opening-scenarios.ts`) |
| Horizon | 365 crop days, 4 phases/day, 1,460 ticks |
| Runtime probe | **Not performed** — no fixed-seed dispatcher probe was authorized; all dynamic claims are marked not re-probed |
| Evidence classes | source-verified, committed-artifact, runtime-probed (none), historical |

The agent persona under which the trace was read: sign/verify a co-op contract, plan 42 days ahead, buy or lease the 200 hp set, check tractor and operator, verify `[sugar_beet]` at activation, watch frost/tare, book a 2.5 ac/h pass, hold roots in a protected clamp for 10–30 (catalog: 20) days, service at 100 h / 500 km, repair breakdowns, lay up for winter, and decide keep/relist/auction. No livestock, bees, orchard, greenhouse or processing line was audited except where lifting directly depends on them.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 4 |
| Low | 2 |

## Stage index (one document per section-3 stage)

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and discovery](01-identity-catalog-discovery.md) | Fully functional |
| 2 | [Acquisition: cash, lease, 42-day lead, used condition](02-acquisition-lease-lead.md) | Fully functional |
| 3 | [Work enabled, crop scope and compatibility](03-work-enabled-compatibility.md) | Fully functional |
| 4 | [Best and worst field conditions](04-field-conditions.md) | Fully functional |
| 5 | [Settings and calibration: best and worst](05-settings-calibration.md) | Partially functional |
| 6 | [Operation, capacity, buffers and refuel](06-operation-capacity-refuel.md) | Fully functional |
| 7 | [Wear, service and breakdown](07-wear-service-breakdown.md) | Fully functional |
| 8 | [Repair and parts](08-repair-parts.md) | Fully functional |
| 9 | [Winter lay-up and cold start](09-winter-layup-cold-start.md) | Fully functional |
| 10 | [Interaction with crop and enterprise served](10-enterprise-interaction.md) | Partially functional |
| 11 | [Resale, auction and NAV](11-resale-auction-nav.md) | Fully functional |
| 12 | [Failure modes and recovery](12-failure-modes-recovery.md) | Fully functional |
| 13 | [Profit, invariants and repeatability](13-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive and negative regression scenarios.
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.

## Resolved since prior audit

The prior pack in this folder was treated as a historical lead only. The following items from the prompt's "Current implementation notes (post-remediation)" were re-derived from current source and are **not** re-reported as open:

- **COMMON-06** — `recommendationId` is admitted for `buy_machine` in `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` and `recommendation_id` normalizes to it via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`.
- **COMMON-08** — `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` codes and posts exactly one 8,500¢ ledger line.
- **Invariants at effect/tick boundaries** — `src/farmbench/runner/dispatcher.ts` calls `src/farmbench/engine/state/invariants.ts#assertStateInvariants` on post-invoke state (line 1620).
- **F-EQ-02** — `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs on every phase of every ruleset (called unconditionally in `createMachinerySystem`).
- **Beet lifting-window refusal** — `src/farmbench/tools/registry/machinery.ts#liftingWindowRefusal` returns `OUTSIDE_LIFTING_WINDOW` at both the buy and lease paths.
- **Prior BT9-COLD-CAP** (no annual cold-exposure cap) is resolved: `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is enforced in `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (line 2643).
- **Prior "cold-start helper absent"** is resolved: `COLD_START_UPSET_PCT` and `COLD_WEAR_MULTIPLIER` are exported and have live callers.

Open items re-verified as current: the 0.8 co-op fallback (BEET-01) and the bushel-only full-clamp preflight (BEET-02), plus used-purchase NAV, missing defoliation order, and two localized drifts.
