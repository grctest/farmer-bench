# Findings and fixes - frost chain

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Guard is stamped for the resolving night but agronomy reads the previous night's guard

- Evidence: `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`
  stamps `frostGuardOrdinal: now` (line 502) when an arm resolves;
  `src/farmbench/engine/agronomy.ts` line 1865 (and 2110) computes
  `guardedLastNight = frostGuardOrdinal === yearIndex * 365 + day - 1`.
- Impact: a guard armed for tonight does not protect tonight's kill check; the
  agent pays 18,000 cents and can still lose the stand.
- Fix: stamp the arm with the ordinal agronomy will compare against
  (`absoluteRunDay` of the protected night minus one in the current convention),
  or replace both sites with one `frostGuardActiveOn(ordinal, year, day)`
  predicate. Add a test that arm-then-night resolves the same night.

## Medium

### M1. Guarded frost still applies an unconditional quality penalty

- Evidence: the agronomy frost path computes `gradedFrostFactor` from
  `frostKillFactor` and folds it into quality even when `guardedLastNight` and
  `frostGuardSurvivalFactor` prevent the kill (agronomy lines 1880-1935;
  `crop-kill-gates.ts` line 193 applies `min(1, survivalFactor)`).
- Fix: when the guard is active, apply the survival factor to the kill decision
  and only the residual damage to quality (or none if fully protected).

### M2. `frostHarvestGateForField` has no production caller

- Evidence: grep shows only its definition in `water-operations.ts` (line 777)
  plus test use; live harvest call sites use `weather.ts#frostHarvestGate`.
- Impact: the perennial-block fallback documented for the field wrapper never
  runs.
- Fix: route the harvest call sites through the wrapper, or move its block fallback into the generic gate and delete it.

### M3. Frost arm records are never pruned

- Evidence: `FrostArmRecord[]` on the water-operations seam accumulates; no
  retention helper removes resolved arms.
- Fix: retain only arms for the current/next night (or a bounded history of N), pruning in `advanceWaterOpsNight`.

### M4. Protection is not severity-toned

- Evidence: `src/farmbench/engine/water-rights.ts#frostProtectionOutcome` returns
  the same 0.85 cap and 18,000-cent cost for any protected night at or below 0 C.
- Fix: scale survival with forecast severity relative to hardiness, and refuse
  protection when the forecast is far below what the guard can offset.

## Low

### L1. Hardiness and structural buffer are not published in the crop/field guide

- Evidence: `FROST_CROP_HARDINESS_C` and `frostBufferC` are engine-owned.
- Fix: publish them as advisory tables in `get_crop_guide`/`get_field_status`.

### L2. Frost override is under-priced at planting

- Evidence: `plantingFrostStandFails` uses a hidden seeded draw; the tool only
  records the risk.
- Fix: return the expected stand loss share for the override in the tool result.

## Checked and working

- One hardiness table feeds planting, protection, kill and harvest
  (C-05 resolved).
- `frostKillFactor` and the kill gate really fail stands with
  `deathCause: 'frost'`.
- Arming is priced, eligibility-gated, capped at four per night, and resolved
  at Night against seeded tMin.
- `frostBufferC` is a real structural buffer applied at the kill gate.
- The harvest frost gate is live on the work-order path.
