# Stage 13 — Invariants, guard paths and 365-day durability

**Gate verdict: Partially functional (source invariants present; runtime durability not verifiable).**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Invariants after notice / hold / appeal / indemnity | Pass (source) | `assertInsuranceState` validates policy ids, premium, coverage dates, settled amount, claim year/clock, adjuster hold, settled year, and paid-without-claim (`invariants-insurance.ts:13-124`). |
| Wired into the hub | Pass | `invariants.ts:96`. |
| After `runTick` | Not runtime-probed | Called by the hub; no execution here. |
| Across year boundary | Pass (source) | settled-year and coverage-year checks (`invariants-insurance.ts:68,112`). |
| Late-notice / blocked / insufficient-evidence / wrong-phase fail safely | Pass | Rejections return unchanged state; denials mark settled (`insurance.ts`; `insurance-night.ts:316-338`). |
| No money mint in 365-day run | Not verifiable | No runtime probe. |

## Trace

- **Tool / schema:** all insurance tools.
- **Handler:** inline closures.
- **Engine mutation:** policy/programs/ledger.
- **Scheduler / Night:** finance Night.
- **Persisted state / invariants:** `invariants-insurance.ts`.
- **Observation / alert:** `TypeError` messages name the policy.
- **Ledger / NAV:** posting guards.
- **Source symbols:** `assertInsuranceState`, `assertStateInvariants`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

The invariant set is substantial and covers the paid-without-claim case
(`invariants-insurance.ts:124`). No invariant breach was found by inspection.
A fixed-seed 365-day run is not claimed as passing because it was not executed.
