# Stage 5 - Payment, permanence and stacking

**Verdict: Partially functional.**

Payment is state-derived (`credits × program.credit_price_cents`), posts once via a
free-text note guard, and both a manual settle tool and a Night expiry sweep can pay it.
Permanence and stacking are where the described reality diverges: the clawback exists,
but the season contract shrinks permanence to one year; stacking compares a record's
*start* year only; and `programStackingAllowed` does not know about ecosystem programs at
all (the real guard is `ecosystemStackingConflict`).

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | `settle_ecosystem_credits`, `cancel_ecosystem_enrollment` | `advanced-systems.ts:1787-1868`, `programs.ts:1178-1286` | source-verified |
| Executed | payment = credits × catalog price, no caller price | `ecosystem-markets.ts:761-769` | source-verified |
| Executed | settle once-guard is `note === 'credits settled'` | `advanced-systems.ts:1807-1809`, `:1845`; `ecosystem-markets.ts:358-365` | source-verified |
| Executed | Night auto-settle on expiry from quoted amount | `ecosystem-markets.ts:666-758`; caller `compliance.ts:321` | source-verified |
| Effective | permanence breach = 2× paid; reversal = declared % | `ecosystem-markets.ts:784-823` | source-verified |
| Effective | clawback posts fine from cash | `programs.ts:1232-1267` | source-verified |
| Effective | stacking = same field + same start year across active records | `ecosystem-markets.ts:287-298` | source-verified |
| Effective | `programStackingAllowed` has no ecosystem ids | `src/farmbench/engine/programs.ts:78-115` (conflict set `:94-103`) | source-verified |
| Effective | certification habitat credit reads any habitat record | `src/farmbench/engine/certifications.ts:331-365` | source-verified |

## Trace

- **Public tool/action and schema**: `settle_ecosystem_credits` (`advanced-systems.ts:1787`),
  `cancel_ecosystem_enrollment` (`programs.ts:1178`).
- **Registration/availability**: no prerequisite.
- **Handler**: settle requires `status === 'verified'` and no settled note
  (`advanced-systems.ts:1804-1809`); cancel computes `yearsHeld`
  (`programs.ts:1208-1211`) and calls `cancelEcosystemEnrollmentRecord` (`:1212-1217`).
- **Engine mutation**: settle posts `cash`/`other_income` and stamps the note
  (`advanced-systems.ts:1828-1858`); cancel posts `fines`/`cash` and lowers processor
  standing (`programs.ts:1232-1266`).
- **Scheduler/Night**: `expireEcosystemRecordsForState` settles verified records at
  contract end (`ecosystem-markets.ts:666-758`), run from the compliance sweep
  (`compliance.ts:321`) and forwards maturities from the financial lifecycle
  (`src/farmbench/engine/financial-lifecycle.ts:243-320`).
- **Persisted state/invariants**: `settledYearIndex`/`settledDay`/`note`
  (`ecosystem-markets.ts:26-32`, `:722-727`).
- **Observation**: `get_ecosystem_markets` reports NAV and `pendingClawbackCents`
  (`advanced-systems.ts:265-280`).
- **Ledger/NAV**: `other_income` credit on settle; `ecosystemNavCents` excludes settled
  records (`ecosystem-markets.ts:581-598`, `:772-781`).

## Notes

- `habitat-acre-year` is the catalog unit (`programs.json:60`), and credits are
  `acres × 1 × years` with uncertainty (`ecosystem-markets.ts:129-149`). At the published
  2200 c price, one acre-year grosses 2200 c against a 400 c fee.
- The manual settle path does not stamp `settledYearIndex`/`settledDay`, so durability
  there rests on the free-text note alone; the Night path does stamp them.
- The pollinator-friendly certification is *granted* by a habitat record
  (`certifications.ts:335-351`) rather than blocked, so biodiversity credits and the
  certification premium can be earned on the same acre.
