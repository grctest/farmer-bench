# Stage 2 — Tool blocking

**Verdict: PARTIAL — the owner capability gate fires correctly for tools whose capability is actually blocked, but the block is narrower than the published capability set and the advertised alternatives depend on crew state.**

## Intent

`lat.md/community-welfare.md#Owner work capacity` says the dispatcher blocks owner-only tools whose capability is listed in `blockedCapabilities` (`OWNER_CAPABILITY_TOOLS`), with `assign_task`, `delegate_work_order` and `hire_worker` offered as alternatives. `lat.md/tool-domains.md#Result codes` and `lat.md/error-model.md#Tool result codes` cover the canonical code vocabulary; `OWNER_CAPABILITY_BLOCKED` is a registered handler code in `src/farmbench/tools/tool-codes.ts:363`.

## What the code does

- `src/farmbench/engine/owner-exposure.ts#OWNER_CAPABILITY_TOOLS:137` maps exactly four tools: `bin_entry→bin_entry`, `spray_field→chemical_handling`, `harvest_field→heavy_machinery`, `manage_livestock→livestock_handling`. `#requiredOwnerCapability:163` is the dispatcher's lookup.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore:929-964` rejects when that capability is in `ownerInjury.blockedCapabilities`, with `code: 'OWNER_CAPABILITY_BLOCKED'`, `capability`, `alternatives`, and `expectedRecoveryDay`.
- Alternatives **branch on `crewHired`** (`:937-956`): `crewHired === 0 → ['get_owner_status','end_day']`; otherwise `['assign_task','delegate_work_order','hire_worker']`. This is a **fix relative to** `agent-readiness-v2/solo-diy-farmer/findings-and-fixes.md#Critical` S1, which recorded the old unconditional hire/delegate list.
- Separately, `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation:179-192` returns `!isOwnerUnavailable(...)` for `W-owner`, so work-order activation/resume is blocked with `OPERATOR_EXHAUSTED` even for tools not in the capability map.

## Runtime evidence (seed 1)

`probe1.ts`/`probe2.ts`, after a rolled severity-2 `heavy_machinery` injury with zero hired crew:

```
harvest_field -> false OWNER_CAPABILITY_BLOCKED
  {"tool":"harvest_field","capability":"heavy_machinery",
   "alternatives":["get_owner_status","end_day"],"expectedRecoveryDay":23}
```

After `hire_worker` (crew 1) the same call returned the same code with `alternatives: ["assign_task","delegate_work_order","hire_worker"]` (`probe2.ts` scenario A). `probe5.ts` confirmed `activate_work_order` with `W-owner` returns `OPERATOR_EXHAUSTED {reason:'owner_unavailable'}`.

Two limits were measured:

1. **One capability per injury.** `probe2.ts` scenario C rolled severity 3 from a chemical + heavy-machinery exposure pair (`cause spray_field`, `blockedCapabilities ['chemical_handling']`). `spray_field` blocked as expected, but `harvest_field` reached `NO_CROP` and `bin_entry` reached `ENTRY_DENIED` — i.e. those owner-only tools were **not** blocked. `blockedCapabilitiesFor` (`labor-system.ts:194`) maps a single exposure kind; there is no union across events.
2. **Validation precedes the gate.** With the same injury, `spray_field`, `bin_entry` and `plant_field` called with minimal/invalid arguments returned `VALIDATION_ERROR` before the owner gate was consulted (`probe1.ts`). An agent probing owner-only tools can therefore see argument errors instead of the advertised lock/alternatives.
3. `OWNER_CAPABILITIES` (`wellbeing-system.ts:339`) has six entries; `night_work` and `heat_work` have **no** tool mapping in `OWNER_CAPABILITY_TOOLS`, so those blocks are inert. `probe1.ts` showed `manage_livestock` returning `OK` when only `heavy_machinery` was blocked — correct, but worth stating because the doc phrasing ("blocks owner-only tools listed in OWNER_CAPABILITY_TOOLS") could be read as blocking all four unconditionally.

## Lock/unlock ledger

- Locked immediately at the Night roll: `harvest_field` (when `heavy_machinery` blocked), `spray_field` (when `chemical_handling` blocked), `bin_entry` (when `bin_entry` blocked), `manage_livestock` (when `livestock_handling` blocked); plus `W-owner` work-order activation/resume via `OPERATOR_EXHAUSTED`.
- Unlocked: never reliably — see stage 6. `expectedRecoveryDay` is computed as `clock.day + OWNER_RECOVERY_DAYS[severity]` (`dispatcher.ts:940-958`), i.e. from severity rather than `recoveryDaysRemaining`, and points at a day on which the tool is still blocked.

## Cross-relevance

- `agent-readiness-v2/solo-diy-farmer/findings-and-fixes.md#Critical` S1 and `stage-4-daily-life.md:16` record the older unconditional alternatives; current source has improved the crew-0 branch, so that part is now **fixed**, while the "only one capability" and "validation-first" nuances are not covered there.
- `agent-readiness-v2/large-crew-multi-foreman-farmer/findings-and-fixes.md` "Regression baseline" confirms `APPROVAL_REQUIRED`, `WORK_ORDER_DELEGATED`, operator qualification and foreman restrictions are live; consistent with the delegation results in stage 4.
- `agent-readiness/findings-and-fixes.md:60` lists the owner-capability gate among confirmed-working dispatcher guards — still true for the mapped capability.

**Classification:** guarded for the mapped capability, **partial** overall (single-capability block, inert capabilities, validation ordering, misleading recovery date).
