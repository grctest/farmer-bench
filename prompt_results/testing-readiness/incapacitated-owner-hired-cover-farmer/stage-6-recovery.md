# Stage 6 — Recovery

**Verdict: UNGUARDED (critical) — the immobile phase ends as designed, but convalescence stalls and owner tools never unlock.**

## Intent

`lat.md/community-welfare.md#Owner work capacity` states that `OWNER_RECOVERY_DAYS` and `OWNER_IMMOBILE_DAYS` drive a deterministic immobile-then-convalescent recovery, after which owner tools unlock; `ownerStatusPayload` publishes condition/capacity/blocked capabilities. `lat.md/livestock.md#Owner load and wellbeing` lists the sick-pay/availability constants; `lat.md/invariants.md#Foundation and extra` notes `assertOwnerWorkState` validates the injury/exposure seams.

## What the code does

`src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick:349-367`:

```
const remaining = Math.max(0, (recoveryDaysRemaining ?? OWNER_RECOVERY_DAYS[severity]) - 1);
const immobile = OWNER_IMMOBILE_DAYS[severity];
unavailable = remaining > OWNER_RECOVERY_DAYS[severity] - immobile;
ownerInjury = remaining === 0 ? clearInjuryDetails(...) : {...ownerInjury, recoveryDaysRemaining: remaining, unavailable};
```

The decrement and `clearInjuryDetails` are **inside `if (wasUnavailable && ownerInjury !== undefined)`** (`:351`). Once `unavailable` flips false at the end of the immobile band, `wasUnavailable` is false on every subsequent Night, so the branch never runs again: `recoveryDaysRemaining` freezes at `OWNER_RECOVERY_DAYS[severity] − OWNER_IMMOBILE_DAYS[severity]`, `clearInjuryDetails` is unreachable, and `blockedCapabilities` is never cleared. `src/farmbench/engine/wellbeing-system.ts#ownerCapacityMultiplier:386` also stops being 0 but is only used for display (`ownerStatusPayload`), so partial capacity never reaches work.

Expected stall values: severity 1 → `7−4 = 3`, severity 2 → `21−14 = 7`, severity 3 → `45−30 = 15` nights remaining, permanently.

## Runtime evidence (seed 1, real Night advances)

`probe4.ts` traced 55 day advances after a rolled injury:

```
SEV 2 TRACE [{day:3,unavailable:true,remaining:20}, {day:13,unavailable:true,remaining:10},
  {day:23,unavailable:false,remaining:7}, {day:33,unavailable:false,remaining:7},
  {day:43,unavailable:false,remaining:7}, {day:53,unavailable:false,remaining:7}]
SEV 2 harvest tool after 55 days false OWNER_CAPABILITY_BLOCKED
  {"tool":"harvest_field","capability":"heavy_machinery",...,"expectedRecoveryDay":78}

SEV 3 TRACE [{day:3,unavailable:true,remaining:44}, {day:23,unavailable:true,remaining:24},
  {day:33,unavailable:false,remaining:15}, {day:43,unavailable:false,remaining:15},
  {day:53,unavailable:false,remaining:15}]
```

`probe2.ts` scenario A independently saw the same sev-2 stall (`remaining 7` from day 16 through day 28) and `A harvest after recovery false OWNER_CAPABILITY_BLOCKED`. `expectedRecoveryDay` keeps growing with the clock (`78` at day ~57) because `dispatcher.ts:941-958` computes it from severity, not from the remaining counter — the advertised unlock day never arrives.

For the sev-3 chemical case, `probe4.ts` showed `harvest_field` returning `NO_CROP` rather than a block (only `chemical_handling` was ever blocked), but `spray_field` remains blocked indefinitely by the same stall.

## Lock/unlock ledger

- Immobility ends deterministically: sev 2 became `unavailable:false` around day 16 (`21−14` nights after the roll); sev 3 around day 33 (`45−30`). This part is guarded.
- Convalescence never ends: `recoveryDaysRemaining` frozen at 7 / 15, `condition` stuck at `recovering`, `capacityMultiplier` stuck mid-band, `blockedCapabilities` never emptied.
- Owner-only tools **never unlock** for the blocked capability. `get_owner_status` still reports the stale `blockedCapabilities`; the dispatcher still returns `OWNER_CAPABILITY_BLOCKED`. This directly contradicts the prompt's stage-6 expectation of unlocking "without an infinite block."

## Cross-relevance

- **Not recorded as such** in `agent-readiness-v2/solo-diy-farmer/findings-and-fixes.md` or `agent-readiness-v2/README.md`. The closest v2 entries are **S3** (convalescent `capacityMultiplier` display-only) and **S6** (21-day cancel during recovery), neither of which identifies the frozen counter or the permanent capability block. Treat this as a **new finding** from this audit.
- `agent-readiness-v2/solo-diy-farmer/stage-5-rest-and-resume.md:17-20` documents the related injury/carry-over problems and proposed `paused_owner_injury` and `wake_when:'owner_fit'` fixes; those address continuity, not the recovery counter itself.
- `lat.md/community-welfare.md#Owner work capacity` and `lat.md/livestock.md#Owner load and wellbeing` describe a full deterministic recovery; the current implementation only completes the immobile portion.

**Classification:** **unguarded** for "then owner tools unlock deterministically without an infinite block." The immobile→convalescent transition is guarded; the convalescent→fit transition is broken.
