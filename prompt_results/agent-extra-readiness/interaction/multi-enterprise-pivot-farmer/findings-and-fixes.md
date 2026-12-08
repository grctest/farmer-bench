# Findings and fixes

Ranked by severity. All source-verified; no runtime probe was run (runtime not re-probed).

## MEP-M1 (Medium) — no `land` domain, so `buy_land` cannot grow the domain set

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/active-domains.ts:11-35` (`activeDomains`) and `:49-107` (`domainCapabilityMap`); purchase at `src/farmbench/tools/registry/leases.ts:738`.
- **Why:** `activeDomains` inspects `livestock`, `apiary`, `machinery`, `structures`, the manure plan and aquaculture ponds, but never `state.land.parcels`. A land purchase therefore changes holdings and NAV but not the published domain or capability set, so the agent's status view cannot see the pivot's land component.
- **Exact fix:** In `activeDomains`, push `'land'` when owned acreage exceeds the opening holding (or when a purchase marker is present), and add a `land` row to `domainCapabilityMap` keyed on `state.land.parcels.length`.
- **Regression scenario:**
  - Positive: after `buy_land`, `get_observation().domains` includes `land` and `capabilities` shows a `land` entry with `enabled && present`.
  - Negative: a legacy run with only leased/opening parcels does not spuriously report an owned-land domain.
- **Re-verified:** `active-domains.ts:11-35` still never reads `state.land`; `buy_land` still mutates parcels and tenure (`leases.ts:738`, `:893-914+`) (source-verified).

## MEP-M2 (Medium) — `domainCapabilityMap` omits `bees`, and `bees` has no consumer

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/active-domains.ts:16-18` (`activeDomains` pushes `apiary`, `bees`) vs `:54-106` (`domainCapabilityMap` rows).
- **Why:** After `manage_bees establish`, `activeDomains` returns both `apiary` and `bees`, but the capability map has only an `apiary` row. No tool declares `prerequisite: 'bees'` (grep of `prerequisite:` shows only `livestock`, `milking_parlor`, `water_system`, `ration inventory lot`), so `bees` is a published domain value with no reader.
- **Exact fix:** Either add a `bees` capability row (present = apiary colonies exist) or drop `bees` from `activeDomains` and use `apiary` everywhere.
- **Regression scenario:**
  - Positive: `capabilities` contains a row for every value in `domains` (bees included) and `enabled` implies `present`.
  - Negative: removing the `bees` alias does not change any tool's availability.
- **Re-verified:** `active-domains.ts:16-18` still pushes `apiary` and `bees`; the map (`:54-106`) still has no `bees` row; no tool declares `prerequisite: 'bees'` (source-verified). Same root cause as F01-3 in the domain-activation report; keep both because each report's fix touches its own scope.

## MEP-L1 (Low) — system-set invariance is asserted only at the next tick

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tick.ts:94-96` (`assertSameSystemSet` call site); `src/farmbench/engine/systems.ts:163` (`createStandardSystems`).
- **Why:** `assertSameSystemSet` runs inside `runTick`, not inside the pivot tools. Invariance holds today because systems are built from immutable options (`dispatcher.ts:410`, `434-435`), but a pivot-time regression would only be caught on the next `endPhase`, and a session that ends without another tick would not catch it.
- **Exact fix:** Optionally have mutating enterprise tools (or a post-purchase hook) assert `assertSameSystemSet(sessionSystems, sessionExpectedSystems)` before returning, so a state-dependent system set fails at pivot time.
- **Regression scenario:**
  - Positive: a pivot that accidentally rebuilt systems from state throws immediately with the missing/extra names.
  - Negative: a normal pivot returns `OK` and the next tick still passes.
- **Re-verified:** `tick.ts:94-96` is still the only `assertSameSystemSet` call site, reached only through `runTick`, whose sole caller is `facade.ts:344` (source-verified).

## Enhancement pass summary

- MEP-M1: Confirmed - no `land` domain is derived from land holdings.
- MEP-M2: Confirmed - `bees` is published but has no capability row or tool consumer.
- MEP-L1: Confirmed - system-set invariance is asserted only on the next tick.
- Invalidated: none. Corrected: none. New findings: none (the pivot tools,
  plan re-baselining and system assembly were re-read; no additional defect met
  the evidence standard).
- Counts: confirmed 3, corrected 0, invalidated 0, new 0.
