# Stage 5 — Permanence and expiry

Question: do credits actually get clawed back and expired, with live callers?

## What works

- **source-verified** expiry is live in two Night paths: `expireEcosystemRecordsForState`
  (`src/farmbench/engine/ecosystem-markets.ts:834-928`) is called from the compliance sweep
  (`src/farmbench/engine/compliance.ts:321`) and the financial-lifecycle pass also expires and settles
  records (`src/farmbench/engine/financial-lifecycle.ts:246-315`).
- **source-verified** term-end settlement now pays verified records automatically through the typed
  ledger once key, with an `ECOSYSTEM_CREDITS_SETTLED` notice
  (`ecosystem-markets.ts:849-898`; `financial-lifecycle.ts:261-295`), so expiry is no longer silent
  for a verified record.
- **source-verified** `ecosystemPermanenceClawback` prices 2× the paid amount on a permanence breach
  or the declared percentage on a reversal (`ecosystem-markets.ts:954-993`), and
  `cancel_ecosystem_enrollment` really posts the clawback as a `fines` debit with cash/AP legs and a
  processor-standing hit (`src/farmbench/tools/registry/programs.ts:1744-1835`).
- **source-verified** `ecosystemNavCents` excludes settled records, so an expired/paid record cannot
  keep NAV value (`ecosystem-markets.ts:942-951`).
- **source-verified** the season contract sets `permanenceYears = min(catalog permanence, 1) = 1`
  (`ecosystem-markets.ts:225`), and `ecosystemYearsHeld` is day-adjusted (`998-1005`).

## Gaps

- Previous finding still present (F1): `ecosystemPermanenceClawback` has no Night caller. Its callers
  are the cancel tool and the read-only pending projection; a practice breach without agent
  cancellation claws back nothing. The prompt's claim that clawback callers were "re-verified live"
  does not establish automatic enforcement.
- New (N6): the two Night passes are not equivalent. `financial-lifecycle.ts` settles at the current
  program price (261) with no CRP check and, when `ecosystemPrograms` is absent, expires a verified
  record **without paying** (298-313); the compliance sweep settles at the verification quote with a
  CRP check but only for records still `verified` (850-867). Whichever runs first wins. The shared
  once key prevents a double payment but not a missed one.
- New (N5): cancellation is a no-op for `enrolled`/`pending` records and still returns `OK`
  (`ecosystem-markets.ts:960-962`, `programs.ts:1730-1731`, `1818-1835`).
- New: `ecosystemPendingClawbackCents` projects a clawback for every verified record, including ones
  already paid and about to expire (`ecosystem-markets.ts:1008-1019`), so the orientation readout
  overstates liability.

## Fix

- Add a Night permanence audit that re-checks verified records against persisted practice evidence
  and cancels breaching records through `cancelEcosystemEnrollmentRecord`, posting the clawback under a
  typed once key and emitting a notice.
- Keep one Night settlement authority (or share one helper) with the verification quote and the CRP
  check; always pass catalog programs.
- Return a rejection for non-verified cancellations, or support an explicit withdrawal.
- Project pending clawback only for unsettled records.

## Verdict

Expiry and auto-settlement are live; permanence is still agent-voluntary, and the duplicate Night
authority can lose a payment. **Gapped.**
