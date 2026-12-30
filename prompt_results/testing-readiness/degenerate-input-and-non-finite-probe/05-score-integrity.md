# Score integrity

## Contract

NAV and terminal outcomes must stay finite and reconcilable after every rejected
probe. `scoreFarmRun` always carries both holding and forced bases and resolves
bankruptcy to the forced basis (`lat.md/scoring.md`, "NAV and outcomes").
`assertNavBreakdownReconciles` keeps the bucket parts summing to the whole, and
state must remain structurally valid (`lat.md/invariants.md`).

## Source inspected

- `src/farmbench/engine/scoring.ts#computeNav` (1141)
- `src/farmbench/engine/scoring.ts#scoreFarmRun` (1408)
- `src/farmbench/engine/scoring.ts#assertNavBreakdownReconciles` (1567)
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (256)
- `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` (397)

## Runtime observations (`seed: "1"`)

| Check | Result |
|---|---|
| Opening `computeNav` (seed 1) | Finite total `22137700` cents; `assertNavBreakdownReconciles` passes |
| `scoreFarmRun(opening, opening, 'completed')` | Finite opening/terminal and both bases; `profitCents: 0`; outcome `completed`; reconciled |
| Zero-acre terminal state | Finite score (`scoreFarmRun(opening, zeroAcreState, 'completed')`, outcome `completed`), zero non-finite buckets |
| Empty-herd state | Finite NAV (`22130500` cents), reconciliation passes |
| `healthPct = NaN` state | `computeNav` stays finite (livestock bucket bounded) while `assertStateInvariants` and `canonicalHash` reject the state |
| After all 20 boundary probes | Opening state hash unchanged; NAV unchanged; session `harnessErrors` stay empty |

No `NaN` or `Infinity` reached a NAV bucket or the terminal outcome in any probe.
`canonicalHash` of the opening and degenerate states never produced a digest when
state values were non-finite, and the valid zero-acre / empty-herd states hashed
cleanly.

## Verdict

**Conformant.** NAV and terminal outcome stayed finite and reconcilable after
every rejected probe, and rejected calls did not mutate state.
