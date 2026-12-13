# Findings and fixes - `eco-carbon-cover`

Severity counts: **Critical 0 - High 1 - Medium 4 - Low 4** (9 findings).
Every finding is source-verified. No runtime probe was performed; regression
scenarios are proposed, not executed.

---

## EC-01 - The same acre-year can be paid twice through two records on one field (High)

- **Location:** `ecosystem-markets.ts#ecosystemStackingConflict` (`:288-299`);
  `verifyEcosystemCreditsForYear` (`:422-494`);
  `verifyEcosystemCreditsFromState` (`:501-579`);
  `enroll_ecosystem_market` (`advanced-systems.ts:1917-2047`).
- **Why it matters:** the stacking conflict compares a candidate record's
  `startedYearIndex` with the **current clock year**, not with the verified
  acre-year. Two active records on the same field and enrollment year block
  each other only while that year is current; in the next year neither matches
  the clock year, so both verify and both settle, each paying the full
  acre-year credit. The unguarded catalog-term enrollment tool is what makes two
  same-field records possible. Not reachable in year 0; reachable once the run
  crosses into year 1 (or on a later-season audit).
- **Fix:** key the conflict on the verified acre-year (e.g. reject when any
  active record on the field overlaps `[yearIndex, yearIndex + 1)`), and add the
  duplicate/stacking guards to `enroll_ecosystem_market` as the season tool has.
- **Positive regression:** a second record on the same field is refused at
  enrollment.
- **Negative regression:** two records enrolled in the same year cannot both be
  verified in a later year; the second returns `PROGRAM_CONFLICT`.

---

## EC-02 - Verification has no record-status gate (Medium)

- **Location:** `ecosystem-markets.ts:422-494`, `:501-579`;
  `advanced-systems.ts:2049-2129`.
- **Why it matters:** a `rejected`, `expired` or `cancelled` record can be
  verified again in a later year because the only once gate is
  `lastVerificationYearIndex`. A cancelled record (after a permanence clawback)
  or an expired one can therefore be re-opened and re-settled, contradicting
  the closed-record state machine and the permanence accounting.
- **Fix:** in `verifyEcosystemCreditsFromState`, reject unless
  `record.status` is `enrolled` or `pending`; return a specific `NOT_ACTIVE`
  reason.
- **Positive regression:** an enrolled record verifies once per year.
- **Negative regression:** a cancelled or expired record returns `NOT_ACTIVE`
  and its credits stay zero.

---

## EC-03 - The catalog-term enrollment tool lacks duplicate, stacking and id guards (Medium)

- **Location:** `advanced-systems.ts:1938-2047` versus the season tool
  `registry/programs.ts:1552-1601`.
- **Why it matters:** `enroll_ecosystem_market` has no
  `ecosystemEnrollmentDuplicate`, no `ecosystemStackingConflict` and no
  existing-record-id check. Duplicate enrollments charge the registry fee and
  then dead-end (they block each other's verification in the same year), and a
  reused record id is only caught by the state invariant, producing a generic
  `INVARIANT_VIOLATION` instead of a specific error.
- **Fix:** share the season tool's guards in one helper used by both tools, and
  return `ALREADY_ENROLLED` / `PROGRAM_CONFLICT` / `record id already exists`.
- **Positive regression:** a second identical enrollment returns
  `ALREADY_ENROLLED` and charges no fee.
- **Negative regression:** a reused record id returns the specific validation
  error and leaves state unchanged.

---

## EC-04 - Measurement uncertainty is caller-declared and defaults to zero (Medium)

- **Location:** `advanced-systems.ts:1976-1984`;
  `registry/programs.ts:1616-1623`; `ecosystem-markets.ts:379-392`,
  `:472-483`.
- **Why it matters:** the credit haircut comes from an enrollment argument, not
  from measurement evidence. Omitted it is zero, so the "measurement
  uncertainty" mechanic only reduces credits for a caller that volunteers a
  value - a caller-controlled economic input that should be state-derived from
  the measurement kind (model/soil test/remote sensing).
- **Fix:** derive uncertainty from persisted evidence (e.g. soil-test precision,
  imagery confidence, a published model default per measurement kind) and
  ignore the caller value, reporting it as `ignoredArgs`.
- **Positive regression:** an imagery-backed record uses the imagery
  confidence-derived uncertainty.
- **Negative regression:** passing `measurementUncertaintyPct: 0` does not
  increase credits.

---

## EC-05 - No tool enumerates ecosystem programs or their terms (Medium)

- **Location:** `advanced-systems.ts#get_ecosystem_markets` (`:284-312`).
- **Why it matters:** enrollment requires the exact program id
  (`eco-carbon-cover`), and the fee, price, term, permanence and eligible crops
  are catalog data that no read tool returns. The agent must already know the
  id from outside the tool surface - hidden state on the Reachable gate.
- **Fix:** include the catalog program list (id, name, kind, practice, eligible
  crops, fee, price, contract and permanence years) in `get_ecosystem_markets`.
- **Positive regression:** the readout lists `eco-carbon-cover` with its terms
  before any enrollment.
- **Negative regression:** an unknown program id is still rejected by action
  tools.

---

## EC-06 - Night auto-settlement cannot fire inside a 365-day horizon (Low)

- **Location:** `ecosystem-markets.ts:170`, `:624-636`, `:667-759`.
- **Why it matters:** a record started on day X of year 0 ends on day X of
  year 1 (absolute day 365 + X), so `expireEcosystemRecordsForState` never
  expires a year-0 record within a 365-day year-0 run, despite the comment
  claiming auto-settlement is reachable in the default ruleset. In-year
  payment depends on the manual tool.
- **Fix:** either accept the manual tool as the in-horizon path (and correct the
  comment), or expire at the season boundary (`endsDay` of the same year) for
  the one-season option.
- **Positive regression:** a one-season record started day 1 auto-settles on day 365.
- **Negative regression:** a 5-year catalog record still expires only at its term end.

---

## EC-07 - `cropId` is an unverified caller label (Low)

- **Location:** `advanced-systems.ts:1967-1975`;
  `ecosystem-markets.ts:107-118`.
- **Why it matters:** the enrolled crop is checked only against the program's eligible list, never against the field's crop stand or history. It has no economic effect (credits depend on acres and kind) but it is a caller label persisted as evidence.

- **Fix:** derive the crop from the field's stand/history or reject a crop not grown on the field.
- **Positive regression:** a corn field enrolls as corn.
- **Negative regression:** claiming soybean on a corn-only field is rejected.

---

## EC-08 - NAV valuation quirks (Low)

- **Location:** `ecosystem-markets.ts#ecosystemNavCents` (`:773-782`);
  `scoring.ts:941-942`, `:1023`.
- **Why it matters:** the NAV bucket subtracts the registry fee that was
  already expensed in cash at enrollment, so interim NAV understates by the fee
  until settlement; and `pendingClawbackCents` is reported but not netted, so a
  record inside its permanence window shows full NAV plus a separate clawback
  liability.
- **Fix:** value the bucket at the gross credit payment and net the pending
  clawback (or document both choices as a haircut).
- **Positive regression:** a verified record's NAV equals its settlement value
  and decreases by the pending clawback.
- **Negative regression:** after settlement the bucket is zero and cash holds
  the payment (no double count).

---

## EC-09 - Manual settlement stamps a free-text note instead of structured settled fields (Low)

- **Location:** `advanced-systems.ts:2192-2197` versus
  `ecosystem-markets.ts:723-728`.
- **Why it matters:** the manual tool writes `note: 'credits settled'` while
  the Night path writes `settledYearIndex`/`settledDay`; dedupe depends on a
  human-readable string, and any later change to the note text would break it.
- **Fix:** stamp the structured fields in the manual tool too.
- **Positive regression:** both paths leave the same settled fields.
- **Negative regression:** a repeated manual settle still returns
  `ALREADY_SETTLED`.
