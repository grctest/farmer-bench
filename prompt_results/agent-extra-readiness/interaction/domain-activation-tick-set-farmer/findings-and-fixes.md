# Findings and fixes - domain-activation tick-set farmer

Severity-ranked. Every finding cites a file/symbol pair with its live-caller chain.
No fixed-seed dispatcher probe was run in this batch, so no finding rests on
runtime output; all are source-verified.

Counts: **2 high, 2 medium, 2 low**.

---

## F1 - HIGH - The observation's `systems` list is a domain-derived reconstruction, not the run's asserted system set

**Evidence**

- `src/farmbench/engine/observe.ts:3120-3128#observedSystemNames` builds
  `StandardSystemOptions` from *state* (`events` always, `animals` if a herd
  exists, `apiary` if colonies exist, `supplyShocks` if `state.supplyShocks` is
  defined) and returns `standardSystemNames(options)`.
- `src/farmbench/engine/observe.ts:3670` publishes that as
  `Observation.systems` (interface at `observe.ts:2256`).
- The real set is built from catalog options in
  `src/farmbench/runner/dispatcher.ts:416-446` and asserted through
  `src/farmbench/runner/phase-advance.ts:116` ->
  `src/farmbench/engine/facade.ts:344` -> `src/farmbench/engine/tick.ts:94-96`.

**Live-caller chain of the defect**

`get_observation` handler (`src/farmbench/tools/registry/observe.ts:315-358`) ->
`buildObservation(state, options)` with no `systemNames` -> `observe.ts:3670` ->
`observedSystemNames(state)`.

`ObservationOptions.systemNames` (`observe.ts:2901`) is the intended override, but
grep over `src/` finds no caller: `observationWithSessionContext`
(`src/farmbench/runner/dispatcher-transcript.ts:63-101`) never passes it, nor does
any dispatcher/season path. The published option is dead.

**Observed divergence (source-level)**

- Before an apiary is established, the observation omits `apiary`, yet the
  session's real set contains it whenever `catalog.apiary` is supplied
  (`dispatcher.ts:424`, `systems.ts:150-151`, `:196-198`) - which is every
  FarmBench run.
- The observation never includes `competitors`, though the session adds the
  competitor hook when the catalog has it (`dispatcher.ts:429-433`,
  `systems.ts:157`, `:212-214`).
- `supplyShocks` appears in the observation only after the first night writes
  `state.supplyShocks` (`src/farmbench/engine/supply-shocks.ts:331-337`), while
  the system is enabled unconditionally (`systems.ts:95`, `:105-112`).
- Net effect: exactly at the activation moment the displayed set *grows*, while
  the asserted set is unchanged.

**Fix**

Pass the session's asserted list into the observation:
in `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext`
(or the `get_observation` handler), call `buildObservation` with
`systemNames: session.expectedSystems`; or change
`observedSystemNames(state)` to take `StandardSystemOptions` assembled by the
same helper the session used. Add a unit test:
`expect(observation.systems).toEqual(session.expectedSystems)` before and after a
`manage_bees establish` call. If the field is meant to be "systems that can act on
this state", rename it (`actingSystems`) and document the difference in
`lat.md/simulation.md#Tick ordering`.

---

## F2 - HIGH - `assertDomainCapabilities` is a tautology; it cannot detect a missing enterprise seam

**Evidence**

- `src/farmbench/engine/active-domains.ts:110-118#assertDomainCapabilities`
  throws only on `enabled && !present`.
- `enabled` is always `activeDomains(state).includes(domain)`
  (`:52-53`, `:57`, `:63`, `:69`, `:75`, `:81`, `:89`, `:99`), and `present` is the
  same state predicate that made the domain active:
  `manure` uses the identical `initialFiledAt !== undefined` expression
  (`:26-27` vs `:83-84`), `aquaculture` both use `ponds.length > 0` (`:31` vs
  `:90`), `extendedSystems` uses the same expression twice (`:99-100`).
- Live callers: `src/farmbench/engine/facade.ts:220` (`createRun`), `:280`
  (`restoreRun`), `:338` (`endPhase`, validation on).
- `bees` and `farm` have no capability row (`active-domains.ts:49-107`).

**Why it matters**

`lat.md/state-model.md:45` advertises it as "the guard that keeps a tool from
operating on an enterprise whose state seam was never populated". Today no
`FarmState` can make it throw, so it is an advisory record dressed as a gate - the
exact pattern the prompt says to treat as a finding.

**Fix**

Make `present` an independent structural check, e.g.:
for `livestock`, verify each herd record's required fields and housing reference;
for `apiary`, verify `apiarySeams`/colony ids and the high-water mark
(`src/farmbench/engine/apiary-gates.ts#allocateColonyId`); for `manure`, verify
the MMP record has filings consistent with `initialFiledAt`
(`src/farmbench/engine/state/manure-invariants.ts:144` already checks
`initialFeePaid` vs `initialFiledAt`); for `aquaculture`, verify each pond's field
exists and is reserved. Add `bees`/`farm` rows and drop the non-domain
`extendedSystems` row. Add a regression test that a hand-built state with an
active domain and a broken seam throws.

---

## F3 - MEDIUM - Apiary activation is not discoverable from the opportunity surface

**Evidence**

- `src/farmbench/engine/profit-opportunities.ts:146-151` defines `bees` with tool
  `manage_bees`, `requires: 'an apiary'`; `:557-558` makes it available only when
  `state.apiary.length > 0`; relevance `:833-834` is 0 otherwise.
- No opportunity advertises establishing an apiary, while a herd bootstrap lever
  exists (`:224-229`, availability `:589-595`).
- The tool itself is advertised without a prerequisite
  (`src/farmbench/tools/livestock/apiary.ts:42-58`), so the path exists but only
  for agents that read `availableTools` rather than `opportunities`.

**Fix**

Add an `apiary_bootstrap` opportunity in `profit-opportunities.ts` with tool
`manage_bees`, `enablingTool: 'manage_bees action=establish'`, available when
`state.apiary.length === 0 && state.finance.cashCents >= hive_value_cents`, and a
relevance weight above the static prefix once the activation is affordable. Add
the id to `AVAILABILITY_CASE_IDS` (the coverage assertion at `:482-500` requires
an availability case for every id).

---

## F4 - MEDIUM - Domain activation changes the tool surface only for `livestock`

**Evidence**

Grep over `src/farmbench/tools`: the only `prerequisite` values declared are
`'livestock'` (`src/farmbench/tools/livestock/livestock.ts:99`, `:162`, `:191`;
`src/farmbench/tools/registry/animal-care.ts:349`, `:909`, `:965`, `:1141`,
`:1516`, `:1586`, `:1720`; `src/farmbench/tools/registry/herd-health.ts:31`,
`:61`, `:145`; `src/farmbench/tools/registry/intercropping.ts:54`) plus two
handler-level checks (`milking_parlor`, `water_system`). No tool is gated on
`apiary`, `bees`, `machinery`, `storage`, `manure` or `aquaculture`; the
`LIVESTOCK_ONLY_TOOLS` set (`src/farmbench/tools/registry.ts:942-952`) is the
other herd gate. `hasDomain` is called only in `tools/registry.ts:967`, `:974`
and `runner/dispatcher.ts:1188`.

**Why it matters**

The prompt asks whether activation is functional beyond bookkeeping. For five of
the six optional domains, the active-domain set is observable but has no
enforcement consequence; a tool can operate on apiary/machinery/etc. state even
when the domain would be inactive (e.g. `manage_bees` without a colony). This is
mostly by design (the tools validate their own state), but the documented
capability-guard rationale overstates what domains gate.

**Fix**

Either (a) extend `prerequisite` gating to the apiary-only mutation actions while
keeping `establish`/`inspect` ungated (a tool-level `prerequisite` is per-entry, so
the apiary tool would need to split into gated and ungated entries), or (b) amend
`lat.md/state-model.md:45` to state that domains gate only herd tools today and
that other domains are observability-only. Prefer (b) plus a targeted gate if a
real bypass is shown.

---

## F5 - LOW - Dead compatibility export `activeEnterpriseDomains`

**Evidence**

`src/farmbench/engine/active-domains.ts:38` exports the alias; grep over `src/`
and `tests/` finds zero callers. `hasDomain` (`:6-8`) delegates to
`activeDomains` directly, and `domainCapabilityMap` has exactly one caller
(`observe.ts:3669`).

**Fix**

Delete the alias (and update any public barrel that re-exports it), or route
`hasDomain` through it to keep one name. If it is part of the public engine
surface (`src/farmbench/public/engine*.ts`), deprecate it rather than delete.

---

## F6 - LOW - Capability-map vocabulary disagrees with the domain set

**Evidence**

`activeDomains` publishes `farm`, `livestock`, `apiary`, `bees`, `machinery`,
`storage`, `manure`, `aquaculture` (`active-domains.ts:11-35`), while
`domainCapabilityMap` reports `livestock`, `apiary`, `machinery`, `storage`,
`manure`, `aquaculture`, `extendedSystems` (`:49-107`). `bees` and `farm` are
missing; `extendedSystems` is not a domain.

**Fix**

Derive the capability rows from one domain list so a domain cannot exist without a
row, and type the domain field as the domain union instead of `string`.

---

## What works (no finding)

- Domain activation is state-derived and live (`active-domains.ts:11-35`), with
  real mutation paths for every enterprise (stage 4 table).
- The tick system set is a pure function of options (`systems.ts:142-160`,
  `163-231`) and is asserted exactly on the live session tick
  (`tick.ts:94-96`, `127-141`; `phase-advance.ts:116`).
- The assembly cache key excludes domains (`facade.ts:49-77`), so activation
  cannot perturb the cached system list.
