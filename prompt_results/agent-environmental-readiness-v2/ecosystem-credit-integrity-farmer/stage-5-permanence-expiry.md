# Stage 5 - Permanence and expiry

Do credits actually get clawed back and expired, with live callers, or are these paper-only helpers?

## Source trace

| Symbol | Location | Live caller |
| --- | --- | --- |
| `ecosystemPermanenceClawback` | `ecosystem-markets.ts:785-824` | `cancelEcosystemEnrollmentRecord` (cancel tool) and `ecosystemPendingClawbackCents` (status read) |
| `ecosystemYearsHeld` | `ecosystem-markets.ts:834-841` | cancel tool (`programs.ts:1719`) and pending-clawback preview |
| `ecosystemPendingClawbackCents` | `ecosystem-markets.ts:844-855` | `get_ecosystem_markets` (`advanced-systems.ts:303-307`) |
| `cancelEcosystemEnrollmentRecord` | `ecosystem-markets.ts:602-621` | `cancel_ecosystem_enrollment` (`programs.ts:1689-1814`) |
| `expireEcosystemRecords` | `ecosystem-markets.ts:639-659` | `expireEcosystemRecordsForState` |
| `expireEcosystemRecordsForState` | `ecosystem-markets.ts:667-759` | `sweepComplianceFilings` (`compliance.ts:319`), run nightly by `settlementSweepsNight` |

## What works

- **Both helpers have live callers.** Expiry runs every Night inside the compliance sweep; clawback is invoked by the cancel tool and previewed by the status tool. The earlier "uncalled helper" concern is resolved in current source.
- `ecosystemYearsHeld` is day-adjusted, so a record one day short of its anniversary is not treated as a full year by the preview and the cancel handler.
- Night expiry marks verified records `expired`, pays their persisted `settlementQuoteCents` once (cash/other_income), stamps `settledYearIndex`/`settledDay` plus a note, and emits `ECOSYSTEM_CREDITS_SETTLED`; unsettled expiry emits `ECOSYSTEM_RECORD_EXPIRED`.
- Permanence breach claws back **twice** the paid amount; an explicit reversal claws back its declared share, and `reversalPct > 100` throws.
- The clawback posts a real fine: cash up to the balance, remainder to `accounts_payable`, plus a counterparty standing hit (`programs.ts:1750-1800`).

## What is broken or missing for an AI agent

- **Cancel cannot cancel a record that is not already in breach or reversal** (`ECO-11`). `ecosystemPermanenceClawback` returns `status: 'verified'` with zero clawback for an enrolled record or a verified record that has met permanence, and `cancelEcosystemEnrollmentRecord` only writes `cancelled` when the clawback status is `cancelled` (`ecosystem-markets.ts:602-621, 791-810`). The tool returns `OK` with `cancelled: false`, the record keeps occupying the field-year stacking slot, and the only exit is term expiry.
- **The standing hit lands on the processor counterparty**, not the regulator or a registry counterparty (`programs.ts:1745-1800`; `COUNTERPARTY` in `reputation.ts:18-40`), so a permanence breach moves an unrelated buyer relationship.
- **Expiry settles only records with a positive quote.** A verified record whose `settlementQuoteCents` is absent or zero (for example one verified through the legacy `verifyEcosystemCredits` helper, which does not stamp it) expires with no payment and no notice of unpaid credits (`ecosystem-markets.ts:691-696`).
- **No clawback at expiry**: a verified record is paid at term end even if its practice is later found to be paper-only, because expiry never re-runs verification.

## Readiness

Live and consequential: both permanence and expiry mutate real state and post real cash. The exit path is incomplete, and the standing attribution is misdirected.

## Fixes

`findings-and-fixes.md` ECO-11.
