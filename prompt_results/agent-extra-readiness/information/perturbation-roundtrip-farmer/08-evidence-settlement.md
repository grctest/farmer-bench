# Stage 8 — Evidence and settlement

**Question:** does the named probe show the renamed run settling to the same
canonical state, or a silently different one?

## Named probe and result

The fixed-seed probe
`probes/probe-01-roundtrip-provider-day.seed1.ts` runs the same one-day
provider loop at seed `1` under `baseline` and `renamed`. The renamed adapter
emits `*_v2` names; the baseline adapter emits canonical names. The resulting
canonical settlement is identical:

- final state hash: `289a9b45862a7895…` in both profiles;
- NAV: `22,051,821` cents in both;
- cash: `9,859,266` cents in both;
- work orders: one, hash `c6e8a8c09bcb3130…` in both;
- read-tool hashes for `get_field_status`, `get_work_orders` and
  `get_observation`: identical;
- `_v2` present in serialized state: **false**;
- renamed alias present in state: **false**.

This is a **pass for the observed renamed round trip**: it did not silently
settle to a different canonical state.

## Supporting probes

- `probes/probe-02-tool-list-reversibility.seed1.out`: 520/520 tool names are
  reversible and collision-free; `translatePerturbedCall` restores name, nested
  args and `callId` exactly; `buildDayPrompt` leaves state untouched.
- `probes/probe-03-prompt-surface.seed1.out`: the prompt exposes `_v2` names on
  the `Available tools:` line, but leaks canonical names in the core-tool
  cheat-sheet and corrupts the truncation marker.
- `probes/probe-04-profile-parity-gate.seed1.out`: V12 fails closed without a
  verifier, but `memoizeVerifiers` passes `undefined` arguments to the
  profile-parity verifier, so a naive equality checker passes a mismatch.

## What is missing from the evidence

1. **Translation evidence is not retained (M1).** Probe 1 shows
   `toolCallTranslations: []` even though the renamed adapter emitted `_v2`
   names, because the successful transcript entry
   (`src/farmbench/providers/session.ts`, lines 1300–1330) omits the field. The
   probe can vouch for the state only because it also captured `emittedCalls`
   in its own script; the product transcript would not show the alias.
2. **No production parity gate (H1).** The settlement equality is demonstrated
   by a local probe, not by a gate that can fail closed in production.
3. **No public CLI path (H2).** The requested `run --seed 1 --perturbation
   baseline|renamed` comparison cannot exercise this path for deterministic
   drivers.
4. **Year-scale parity unproven.** The full 365-day season was not re-run. The
   committed seed-1 reference artifact is baseline-only
   (`docs/reference/scripted-year-baseline.json`).

## Verdict for this stage

**PASS with caveats.** The named probe shows the renamed run settling to the
same canonical state and settlement at seed 1; evidence completeness,
production verification and year-scale confirmation remain open (H1, H2, M1).
