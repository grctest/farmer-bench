# Stage 8: Evidence and settlement

Does the fixed-seed probe show each active domain validated, offered and
automated at settlement, or is coverage cosmetic?

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Observation, prompt and notices |
| Reachable | Pass | All three seams have live callers |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Partial | Validator + opportunity pass; night coverage partial |
| Observable | Pass | Domains, capabilities, opportunity list, automation notices |
| Settled | Pass | Derived state plus persisted automation effects |
| Repeatable | Pass | Seeded |

## Trace

- Tool/schema: observation, prompt opportunities, automation notices.
- Registration/availability: see stages 3-5.
- Handler: `assertStateInvariants`, `visibleProfitOpportunities`,
  `runNightAutomations`.
- Engine mutation: validation throws only on bad state; opportunities are
  read-only; automations mutate through asset effects.
- Scheduler/Night caller: tick.ts:117 and scheduler/index.ts:2100-2107.
- Persisted state/invariants: hub plus extended systems.
- Observation/alert: observe.ts:3240-3241; dispatcher.ts:1185.
- Ledger/NAV: automation charges only.
- Source symbols: as cited.
- Evidence class: source-verified; no runtime transcript.

## Notes

Coverage is not cosmetic for validation and opportunities: both are derived
from the live domain set. It is incomplete for night automation, which is the
basis of the Partially functional verdict.
