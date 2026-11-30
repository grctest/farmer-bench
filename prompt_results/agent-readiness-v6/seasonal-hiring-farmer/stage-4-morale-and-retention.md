# Stage 4: morale and retention (seasonal-hiring, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `get_worker_performance`, `set_worker_schedule` | `labor-performance.ts`, `tools/registry/labor.ts` | M/A/E | source-verified |
| Effective | `moraleBand`, `resignationRisk` | `engine/crew-morale.ts` | fatigue/hours/lateness/housing/injury | source-verified |
| Executed | `updateWorkerDay`, `settleWorkerPay`, `runNightDomainPasses` | `engine/labor.ts`, `engine/labor-system.ts` | quit rolls, accrued wages payable | source-verified |
| Observable | notice uniqueness | `core/ids.ts#uniqueNoticeId` | deduplicated alerts | source-verified |
| Recoverable (gap) | reserve status | helpers in `labour-management.ts`, no read | H-04 | source-verified |

## Trace

`moraleBand`/`resignationRisk` derive from persisted fatigue, hours, pay lateness, housing and injuries; `updateWorkerDay`/`settleWorkerPay` accrue wages, and `createLaborSystem`/`runNightDomainPasses` run owner-only and hired-crew Night paths with unique notices. A quit leaves accrued wages payable, so timely hiring/payroll changes retention and capacity. The reserve bond/wage numbers are visible only in `set_labour_reserve` tool results — no dedicated state readout (H-04, Low). No runtime probe was executed.

Finding link: [H-04](../findings-and-fixes.md#h-04--emergency-reserve-helpers-are-wired-internally-but-not-surfaced-as-a-state-readout).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) H-04 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labour-compliance.ts`. Historical stage analysis above is retained; no runtime probe was run.
