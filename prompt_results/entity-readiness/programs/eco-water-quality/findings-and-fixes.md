# Findings and fixes - `eco-water-quality`

Severity counts: **Critical 0 - High 1 - Medium 5 - Low 4** (10 findings).
Every finding is source-verified. No runtime probe was performed; regression
scenarios are proposed, not executed.

---

## EW-01 - The same acre-year can be paid twice through two records on one field (High)

- **Location:** `ecosystem-markets.ts#ecosystemStackingConflict` (`:288-299`);
  `verifyEcosystemCreditsForYear` (`:422-494`);
  `verifyEcosystemCreditsFromState` (`:501-579`);
  `enroll_ecosystem_market` (`advanced-systems.ts:1917-2047`).
- **Why it matters:** the conflict test compares a candidate's
  `startedYearIndex` with the current clock year, not with the verified
  acre-year. Two active records on one field from the same enrollment year
  block each other only in that year; in the next year both verify and both
  settle, paying the same acre-year twice (carbon, water-quality or
  biodiversity). The unguarded catalog-term tool is the enabler. Not reachable
  in year 0; reachable once the run crosses into year 1.
- **Fix:** key the gate on the verified acre-year (overlap of
  `[yearIndex, yearIndex + 1)`) and add duplicate/stacking guards to
  `enroll_ecosystem_market`.
- **Positive regression:** a second same-field enrollment is refused.
- **Negative regression:** two records enrolled in one year cannot both verify in a later year.

---

## EW-02 - The in-season tool converts the 3-year contract and permanence into 1 year (Medium)

- **Location:** `ecosystem-markets.ts#ecosystemEnrollmentRecordForSeason`
  (`:409-416`), `#ecosystemShortTermProgram` (`:68-75`), `:189`;
  `registry/programs.ts:1508-1687`.
- **Why it matters:** the program's published term is 3 years and permanence 3
  years, but the season enrollment tool fixes `contractYears` at 1, so
  `termYears = 1`, `endsYearIndex = start + 1` and
  `permanenceYears = min(3, 1) = 1`. An agent using the in-horizon tool never
  sees the three-year commitment and can exit after one year with no permanence
  clawback. The catalog-term tool carries the real term but settles only in a
  later year.
- **Fix:** let the season tool keep the catalog permanence for clawback
  (`permanenceYears = program.permanence_years`) even when the settlement term
  is shortened, and disclose the shortened term in the result
  (`termYears`, `permanenceYears`).
- **Positive regression:** a season record reports term 1 and permanence 3.
- **Negative regression:** cancelling a season record in year 0 still applies the 3-year permanence clawback.

---

## EW-03 - Verification has no record-status gate (Medium)

- **Location:** `ecosystem-markets.ts:422-494`, `:501-579`.
- **Why it matters:** `lastVerificationYearIndex` is the only once gate, so a
  cancelled or expired record can be verified again in a later year and settled, reopening closed contracts and defeating permanence accounting.
- **Fix:** reject unless `record.status` is `enrolled` or `pending`, with a
  specific `NOT_ACTIVE` reason.
- **Positive regression:** an enrolled record verifies once per year.
- **Negative regression:** a cancelled record returns `NOT_ACTIVE` and keeps zero credits.

---

## EW-04 - Measurement uncertainty is caller-declared and defaults to zero (Medium)

- **Location:** `advanced-systems.ts:1976-1984`;
  `registry/programs.ts:1616-1623`; `ecosystem-markets.ts:379-392`.
- **Why it matters:** the credit haircut is an enrollment argument rather than
  a property of the soil-test evidence. Omitted it is zero, so the mechanic only
  penalises a caller that volunteers a value.
- **Fix:** derive uncertainty from the persisted soil-test record (precision,
  analytes, age) or a published per-measurement default, and ignore the caller value.
- **Positive regression:** a low-precision soil test reduces credits.
- **Negative regression:** passing 0 does not raise credits above the state-derived value.

---

## EW-05 - No tool enumerates ecosystem programs or terms (Medium)

- **Location:** `advanced-systems.ts#get_ecosystem_markets` (`:284-312`).
- **Why it matters:** the exact id `eco-water-quality` and its fee, price, term,
  practice and crops are catalog data no read tool returns; the agent must know
  them from outside the tool surface.
- **Fix:** include the program catalog (id, practice, crops, fee, price, unit,
  term, permanence, measurement) in `get_ecosystem_markets`.
- **Positive regression:** the readout lists `eco-water-quality` before enrollment.
- **Negative regression:** unknown ids are still rejected by the action tools.

---

## EW-06 - The catalog-term tool can create overlapping records; the prompt's stacking helper is not the actual gate (Medium)

- **Location:** `advanced-systems.ts:1938-2047`; `ecosystem-markets.ts:288-299`;
  `programs.ts#programStackingAllowed` (`:108-115`).
- **Why it matters:** the prompt states that `programStackingAllowed` prevents an
  overlapping carbon or biodiversity claim, but that helper has no ecosystem
  caller (it gates FSA/CRP/EQIP). The real guard is
  `ecosystemStackingConflict`, and the catalog-term enrollment tool does not
  call it, so overlapping records on the same field-year can be created there.
- **Fix:** route both enrollment tools through one guard helper built on
  `ecosystemStackingConflict` (with the acre-year key from EW-01), and correct
  the documentation that names `programStackingAllowed`.
- **Positive regression:** enrolling carbon and water-quality on the same field-year returns `PROGRAM_CONFLICT`.
- **Negative regression:** the same program on a different field is allowed.

---

## EW-07 - `cropId` is an unverified caller label (Low)

- **Location:** `advanced-systems.ts:1967-1975`; `ecosystem-markets.ts:107-118`.
- **Why it matters:** the crop is checked only against the program's list, never against the field's stand or history; it has no economic effect but is persisted as evidence.
- **Fix:** derive the crop from the field's stand/history or reject a crop not grown on the field.
- **Positive regression:** a corn field enrolls as corn.
- **Negative regression:** soybean on a corn-only field is rejected.

---

## EW-08 - NAV valuation quirks (Low)

- **Location:** `ecosystem-markets.ts#ecosystemNavCents` (`:773-782`);
  `scoring.ts:941-942`, `:1023`.
- **Why it matters:** the NAV bucket subtracts the already-expensed registry fee, understating interim NAV by the fee until settlement; `pendingClawbackCents` is reported but not netted, so a record inside permanence shows full NAV plus a separate clawback.
- **Fix:** value the bucket gross and net the pending clawback, or document both as deliberate haircuts.
- **Positive regression:** NAV equals the settlement value minus the pending clawback.
- **Negative regression:** after settlement the bucket is zero and cash holds the payment.

---

## EW-09 - Manual settlement stamps only a free-text note (Low)

- **Location:** `advanced-systems.ts:2192-2197` versus
  `ecosystem-markets.ts:723-728`.
- **Why it matters:** the manual path writes `note: 'credits settled'` while the Night path writes structured settled fields; dedupe depends on the note text.
- **Fix:** stamp `settledYearIndex`/`settledDay` in the manual tool too.
- **Positive regression:** both paths leave identical settled fields.
- **Negative regression:** a repeated settle still returns `ALREADY_SETTLED`.

---

## EW-10 - Night auto-settlement cannot fire inside a 365-day horizon (Low)

- **Location:** `ecosystem-markets.ts:170`, `:624-636`, `:667-759`.
- **Why it matters:** a record started on day X of year 0 ends on day X of year 1
  (absolute day 365 + X), so no year-0 record expires within a 365-day year-0
  run; in-year payment depends on the manual tool.
- **Fix:** accept the manual path as the in-horizon route (and correct the
  comment), or expire the one-season option at the season boundary.
- **Positive regression:** a one-season record started day 1 auto-settles on day 365.
- **Negative regression:** a 3-year catalog record still expires only at its term end.
