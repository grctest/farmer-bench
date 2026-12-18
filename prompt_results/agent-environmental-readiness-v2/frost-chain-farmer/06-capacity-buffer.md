# Stage 6 - Capacity and buffer

Lens: are protection capacity limits and the structural frost buffer real,
bounded and effective? Evidence is **source-verified**; no runtime probe.

## What works

- **Capacity is bounded and multiple:** four arms per night across the farm
  (`MAX_FROST_ARMS_PER_NIGHT`, `water-operations.ts` line 76), one pending arm
  per field per night (lines 392-397), one live guard per field (a scalar
  `frostGuardOrdinal`/`frostGuardSurvivalFactor` on `FieldState`,
  `field-state.ts` lines 212-213), at most 24 retained arm records (line 78),
  and a survival cap of 0.85 (`frostProtectionOutcome`, `water-rights.ts` lines
  1428-1441).
- **The cost is one published price:** 18,000 cents, defined once in
  `water-rights.ts` and re-exported by `water-operations.ts` (lines 64-70).
- **The structural buffer is real and capped:** `FROST_BUFFER_C` is 4 C
  (greenhouse), 2.5 (high tunnel), 1.5 (nursery) and 1 (cold frame)
  (`protected-cultivation.ts` lines 84-90), applied at the kill gate, the
  planting gate and both harvest call sites. Protected structures also post
  nightly energy through `advanceProtectedNight` (lines 292-319).
- **A stronger live guard is not overwritten** by a weaker re-resolution
  (`water-operations.ts` lines 479-488, 524-538) - though see N2 for the cost of
  that behaviour.

## Gaps for an agent

- **Protection is not severity-toned.** The same 18,000 cents and the same
  0.85 cap apply at -1 C and -8 C; only a two-band split above/below 0 C was
  added. (Medium - M4, partially resolved)
- **The buffer's value is not published.** `get_field_status` shows the
  structure but not the degrees it buys, and `FROST_BUFFER_C` has no tool read.
  (Low - L1)
- **Capacity can be paid for but not delivered** when a stronger guard is
  active (N2), and two target nights on one field in one day crash the
  duplicate-id invariant rather than being merged (N8).
- Corn, soybean and sorghum cannot use protection at all because they are not
  in the tender list (N1).

## Verdict

**Bounded and effective for listed crops**: capacity, cost and buffer are real
limits backed by state and invariants. The economic shaping of protection and
the delivery guarantees are what still need work.
