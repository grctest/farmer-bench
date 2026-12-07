# Stage: basis parity (holding vs forced)

Whether terminal and holding NAV are reported without a hidden uplift.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Outcome resolution | n/a | n/a | `scoreFarmRun` | none | none | none | resolved outcome | none | `src/farmbench/engine/scoring.ts:1028-1046` | source-verified |
| Both bases carried | n/a | n/a | `FarmScoreBreakdown` | none | none | none | `openingBases`/`terminalBases` | both marks | `scoring.ts:1072-1100` | source-verified |
| NAV basis selection | n/a | n/a | `navFor` | none | none | none | basis label | holding/forced | `src/farmbench/engine/state/nav.ts:29-35` | source-verified |

## Trace

- Bankruptcy is authoritative: a caller-supplied `completed` cannot select the
  holding basis for a bankrupt terminal state (`scoring.ts:1034-1037`).
- `opening` is always the holding mark; `terminal` follows the resolved outcome
  (`scoring.ts:1080-1084`), and both bases are returned for opening and terminal
  (`scoring.ts:1093-1100`) so a report cannot silently choose a different basis.
- `navFor` labels the returned value with its basis, preventing an unlabeled
  mix-up (`nav.ts:29-35`).

## Conclusion

Fully functional. No hidden uplift: a forced outcome is scored on the haircut
basis and the holding figure remains available for audit.
