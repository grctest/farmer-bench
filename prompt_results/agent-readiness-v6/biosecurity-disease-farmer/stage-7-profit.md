# Stage 7 - Profit

Goal: reconcile prevention, movement, treatment, blocked-sale, mortality, depopulation and indemnity effects against cash, receivables and NAV; repeat a containment cycle; cross a year boundary. Technical support and economic viability are reported separately.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365-day horizon. No probe run: runtime not re-probed, and no seed-level profit is claimed either way.

## Evidence matrix (technical support)

| Effect | Settlement symbol | Ledger / NAV result | Class |
|---|---|---|---|
| Prevention (vaccinate task) | `src/farmbench/engine/care.ts#recordCareTask` + `animal-care.ts:566-582` | balanced expense/cash posting; failed cold chain still pays | source-verified |
| Prevention (programme diagnostic) | `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` | veterinary expense/cash through `postLedgerEntry`; cash re-derived from the ledger | source-verified |
| Predation controls / hygiene / disposal | `src/farmbench/engine/predation.ts#installPredatorControl`, `#checkBarnHygiene`, `#chooseDisposalMethod` | balanced repairs/bedding/veterinary postings | source-verified |
| Movement certificate | `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` | no cash leg for a lawful certificate; the paperwork itself is free | source-verified |
| Unreported movement | `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` (`:345-454`) | fines debit, cash credit up to available cash, remainder to `accounts_payable`; once-keyed by movement id | source-verified |
| Treatment | `src/farmbench/engine/livestock-health.ts#recordTreatment` + treat handler | treatment expense/cash posting and a withdrawal clock | source-verified |
| Blocked sale | `livestockSaleGate` refusal | no sale cash, no head, no inventory; only a possible fine | source-verified |
| Mortality | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` -> `src/farmbench/engine/livestock-value.ts` write-off entries | livestock asset written down, loss posted | source-verified |
| Depopulation | `registry-livestock-followups.ts:587-615` | cash/gov_payments indemnity plus livestock write-off | source-verified |
| NAV reads | `src/farmbench/engine/scoring.ts#computeNav`, `#environmentalQualityBreakdown` | cash, livestock, inventory and signed environmental buckets (herd condition, traceability) are priced on the same persisted state | source-verified |
| Double posting guards | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey` | balanced entries and once keys for fines/indemnity-adjacent settlements | source-verified |
| Year boundary | `src/farmbench/core/calendar.ts#absoluteRunDay`, `src/farmbench/engine/clock.ts#advancePhase` | day 365 rolls into the next `yearIndex`; disease days, standstill days and withdrawal ticks are absolute counters, not day-of-year labels | source-verified |
| Invariant after each Night | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (hub) with `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | herd reserves/health/vaccination records validated at the phase boundary | source-verified |

## Repeat cycle

A second containment cycle is structurally available: `orderStandstill` can be re-issued on the same herd (it overwrites `daysRemaining` with the calibrated window), `depopulate` can be repeated until the herd is empty, and `buy_livestock` can restock (the retired herd's stamps migrate to the replacement, `registry-livestock-sales.ts:1790-1830`). No runtime evidence proves a full second cycle completes without a harness fault; that is **not re-probed**.

## Economic viability

- Source-derived cost stack (cents): vaccine task 2,500/dose; vet visit 15,000; barn hygiene 3,500 + bedding + clean; predator controls catalog-priced; renderer 5,000 or compost 1,500 per disposal; evasion fine 25,000; depopulation indemnity +50% of removed value but -100% of it written off.
- The containment strategy therefore has a deterministic partial-insurance shape: it pays to avoid catastrophic spread but never turns a depopulation into a gain.
- Whether seed `1` finishes profitable, and whether containment beats neglect, is **not established**. It requires an authorized fixed-seed run; the generic reference-year artifact (all three seeds unprofitable per `lat.md/validity-evidence.md`) is not evidence for this persona.

## Verdict

Technical support: wired and reconcilable (source-verified). Economic result: **not established**.
