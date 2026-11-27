# Stage 9 — Settlement and ledger/NAV

Stage 9 asks whether `postLedgerEntry` debits `contractor_expense` and credits cash exactly once at `ratePerAcre × acres`, whether a second charge is posted at work-order completion, whether `scoreFarmRun` counts the expense and delivered grain in NAV, and whether the +2 reputation on honouring is applied once and survives the next tick/year. Verdict: **partially functional** — immediate settlement posts once and NAV sees both sides, but the future-booking path debits full cost with no grain and no +2 (CCH-01, CCH-07). No runtime probe was run.

## Gate assessment

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | Ledger/NAV reads are phase-free system outputs |
| Reachable | Pass | Both settle paths reached by the single tool |
| Executed | Pass | `postLedgerEntry` called on immediate, Night and cancel paths |
| Effective | Fail for future bookings | No inventory/stand effect though full cost posted |
| Observable + recoverable | Partial | `CONTRACTOR_BOOKING_SETTLED` notice overstates success |
| Settled + durable | Partial | Cash/ledger durable; no receivable/inventory on future path |
| Repeatable + economical | Fail for future bookings | Full debit with zero tonnage |

## Evidence matrix

| # | Material claim | Exact source symbol / line | Evidence class | Result |
|---|---|---|---|---|
| E1 | Immediate path posts `contractor_expense`/cash once | `machinery.ts:1317-1328` | source-verified | pass |
| E2 | `applyCropWorkOrderCompletion` does not post a second contractor charge | `crop-completion.ts:1304-1347` posts only repair/damage entries; contractor charge stays in `machinery.ts` | source-verified | pass |
| E3 | Cash derived from ledger after posting | `machinery.ts:1395-1399` (`accountBalanceCents(chargedLedger,'cash')`) | source-verified | pass |
| E4 | Future path posts full locked cost at Night once | `coop-system.ts#settleDueContractorBookings:479-492` | source-verified | pass (charge) / fail (effect) |
| E5 | No second charge after Night settlement | booking item removed (`coop-system.ts:500`); exact-id notice dedupe (`:417-418`) | source-verified | pass |
| E6 | NAV includes cash and graded inventory | `scoring.ts#computeNav:635-640`, `#scoreFarmRun:813-852` | source-verified | pass |
| E7 | `contractor_expense` reconciles through ledger | `ledger.ts#CHART_OF_ACCOUNTS:90`, `#postLedgerEntry:132-190`, `#assertLedgerBalanced:214` | source-verified | pass |
| E8 | +2 reputation on honouring applied once | `machinery.ts:1392-1406` (immediate only) | source-verified | partial (CCH-07) |
| E9 | +2 on future-booking honour | `coop-system.ts:493-512` has no `adjustReputation` | source-verified | fail (CCH-07) |
| E10 | Delivered crop survives next tick/year boundary | inventory lot persisted; tick invariants at `tick.ts#runTick:102-104`; `assertStateInvariants:89-149` | source-verified | pass (immediate only) |
| E11 | Fractional cost breaks Night ledger post | `machinery.ts:1130` → `coop-system.ts:488` → `ledger.ts#validateEntries:402` | source-verified | fail (CCH-02) |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` (immediate and `startDay`/`bookOnly` variants), `cancel_contractor_booking`; no separate settlement tool — Night is automatic.
- **Registration / availability predicate.** `machinery.ts:886-893`, `:1428-1435`; `registry.ts#availableToolsForState:510`; phase `M/A/E` means settlement cannot be triggered manually at Night.
- **Handler.** Immediate charge/effect at `machinery.ts:1237-1424`; future booking persists `scheduled` item at `:1149-1164`; cancellation at `:1437-1503`.
- **Engine mutation.** Ledger postings and cash updates; inventory/stand from `applyCropWorkOrderCompletion`; `scheduled` removal at Night; reputation updates on immediate honour and explicit cancel.
- **Scheduler / Night caller.** `tick.ts#runTick:80-106` → `labor` system → `runNightDomainPasses` (`labor-system.ts:583-614`, call at `:606`) → `settleDueContractorBookings` (`coop-system.ts:402-514`) → `postLedgerEntry` (`:480-492`).
- **Persisted state + invariants.** Every tick checks `assertStateInvariants` (`tick.ts:103`), including ledger balance (`invariants.ts:123`), finance (`invariants.ts:96`), scheduled ids (`invariants.ts:829-831`) and reputation (`invariants.ts:131`). Contractor booking contents are not invariant-validated (`invariants-extra.ts:613-641`).
- **Observation / alert.** `CONTRACTOR_BOOKING_SETTLED` notice (`coop-system.ts:501-510`); postings in `buildObservation` (`observe.ts` postings view); `get_machinery_status`/`get_contractor_market` readouts.
- **Ledger / NAV settlement.** Debit `contractor_expense`, credit `cash` at the locked cost; NAV reads cash via `scoring.ts#computeNav:635-640`; delivered grain enters NAV through inventory lot pricing. No receivable is created for a future booking, so a lapsed booking cannot be scored as a loss beyond the cash actually debited.
- **Exact source symbols.** `engine/ledger.ts#postLedgerEntry#validateEntries#accountBalanceCents`; `engine/coop-system.ts#settleDueContractorBookings`; `tools/registry/machinery.ts#hire_contractor#cancel_contractor_booking`; `engine/scoring.ts#scoreFarmRun#computeNav`; `engine/tick.ts#runTick`; `engine/state/invariants.ts#assertStateInvariants`.
- **Evidence class.** All source-verified. Committed-artifact intent: `lat.md/finance.md:7-11`, `lat.md/scoring.md`, `lat.md/agent-readiness.md:29-35`. Runtime behavior **not re-probed**, so no claim about a 365-day fixed-seed NAV outcome.

## Findings

CCH-01 (Critical), CCH-07 (Medium), CCH-02 (Critical). Fixes and regression scenarios are in `findings-and-fixes.md`.
