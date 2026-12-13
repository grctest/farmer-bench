# Findings and fixes - `eco-biodiversity`

Severity counts: **Critical 0 - High 1 - Medium 7 - Low 4** (12 findings).
Every finding is source-verified. No runtime probe was performed; regression
scenarios are proposed, not executed.

---

## EB-01 - The same acre-year can be paid twice through two records on one field (High)

- **Location:** `ecosystem-markets.ts#ecosystemStackingConflict` (`:288-299`);
  `verifyEcosystemCreditsForYear` (`:422-494`);
  `verifyEcosystemCreditsFromState` (`:501-579`);
  `enroll_ecosystem_market` (`advanced-systems.ts:1917-2047`).
- **Why it matters:** the conflict test compares a candidate's
  `startedYearIndex` with the current clock year, not with the verified
  acre-year. Two active records on one field from the same enrollment year
  block each other only in that year; in the next year both verify and settle,
  each paying a full acre-year. The unguarded catalog-term tool is the enabler.
  Not reachable in year 0; reachable once the run crosses into year 1.
- **Fix:** key the gate on the verified acre-year (overlap of
  `[yearIndex, yearIndex + 1)`) and add duplicate/stacking guards to
  `enroll_ecosystem_market`.
- **Positive regression:** a second same-field enrollment is refused.
- **Negative regression:** two records enrolled in one year cannot both verify in a later year.

---

## EB-02 - Remote-sensing measurement does not require remote-sensing evidence (Medium)

- **Location:** `ecosystem-markets.ts:463-477`, `:488`;
  `ecosystemImageryEvidence` (`:346-357`); `registry/imagery.ts:26-55`.
- **Why it matters:** the program's measurement is `remote_sensing`, but a
  missing imagery order only raises uncertainty by 5% and marks the result
  advisory; credits are still issued. The binding evidence is the agent-written
  operations log. An agent that never orders imagery earns nearly full credits.
- **Fix:** for `remote_sensing` programs, reject with `missing_remote_sensing`
  when no fresh imagery order exists (as the soil-test kind already rejects), or
  document the advisory haircut as the intended default.
- **Positive regression:** with fresh imagery the record verifies at full credits.
- **Negative regression:** without imagery the record is rejected, not paid advisory.

---

## EB-03 - The in-season tool converts the 5-year contract and permanence into 1 year (Medium)

- **Location:** `ecosystem-markets.ts:36`, `:68-75`, `:189`, `:409-416`.
- **Why it matters:** the catalog term is 5 years and permanence 5 years, but
  the season tool fixes `contractYears = 1`, so `termYears = 1`,
  `endsYearIndex = start + 1` and `permanenceYears = min(5, 1) = 1`. An agent
  using the in-horizon tool never experiences the five-year commitment and can
  exit after one year with no permanence clawback.
- **Fix:** keep `permanenceYears = program.permanence_years` for clawback even
  when the settlement term is shortened, and disclose the shortened term.
- **Positive regression:** a season record reports term 1 and permanence 5.
- **Negative regression:** cancelling a season record in year 0 still applies the 5-year permanence clawback.

---

## EB-04 - Verification has no record-status gate (Medium)

- **Location:** `ecosystem-markets.ts:422-494`, `:501-579`.
- **Why it matters:** `lastVerificationYearIndex` is the only once gate, so
  cancelled or expired records can be verified again in a later year and
  settled, reopening closed contracts and defeating permanence accounting.
- **Fix:** reject unless `record.status` is `enrolled` or `pending`, with a
  specific `NOT_ACTIVE` reason.
- **Positive regression:** an enrolled record verifies once per year.
- **Negative regression:** a cancelled record returns `NOT_ACTIVE` with zero credits.

---

## EB-05 - Measurement uncertainty is caller-declared and defaults to zero (Medium)

- **Location:** `advanced-systems.ts:1976-1984`;
  `registry/programs.ts:1616-1623`; `ecosystem-markets.ts:379-392`.
- **Why it matters:** the credit haircut is an enrollment argument, not a
  property of the remote-sensing evidence; omitted it is zero, so honest
  callers are penalised and nobody else.
- **Fix:** derive uncertainty from imagery confidence/age or a published per-measurement default and ignore the caller value.
- **Positive regression:** stale imagery reduces credits.
- **Negative regression:** passing 0 cannot raise credits above the state-derived value.

---

## EB-06 - No tool enumerates ecosystem programs or terms (Medium)

- **Location:** `advanced-systems.ts#get_ecosystem_markets` (`:284-312`).
- **Why it matters:** the exact id `eco-biodiversity` and its fee, price,
  practice, crops, term and permanence are catalog data no read tool returns.
- **Fix:** include the program catalog (id, practice, crops, fee, price, unit,
  term, permanence, measurement) in `get_ecosystem_markets`.
- **Positive regression:** the readout lists `eco-biodiversity` before enrollment.
- **Negative regression:** unknown ids are still rejected by action tools.

---

## EB-07 - One habitat acre can back both a pollinator-friendly certification and a biodiversity credit (Medium)

- **Location:** `certifications.ts#certificationHabitatWorkRecorded`
  (`:342-376`), used at `:448-455`; `ecosystem-markets.ts:288-299`.
- **Why it matters:** the certification's habitat prerequisite is satisfied by
  an active habitat ecosystem record (or a habitat log entry), and nothing
  prevents the same acre from also earning `eco-biodiversity` credits or checks
  the two against each other. The stacking helper only compares ecosystem
  records, not certifications.
- **Fix:** either declare the overlap intended and document it, or add an
  exclusivity/stacking rule between certification habitat evidence and
  biodiversity credit records on the same field-year.
- **Positive regression:** a habitat record backing a certification is disclosed as such in both readouts.
- **Negative regression:** if exclusivity is intended, the second claim on the same acre-year is rejected with a specific code.

---

## EB-08 - The catalog-term tool can create overlapping records; the documented stacking helper is not the actual gate (Medium)

- **Location:** `advanced-systems.ts:1938-2047`; `ecosystem-markets.ts:288-299`;
  `programs.ts#programStackingAllowed` (`:108-115`).
- **Why it matters:** the prompt states that `programStackingAllowed` prevents an
  overlapping claim, but that helper has no ecosystem caller. The real guard is
  `ecosystemStackingConflict`, and `enroll_ecosystem_market` does not call it,
  so overlapping records can be created there.
- **Fix:** route both enrollment tools through one guard built on
  `ecosystemStackingConflict` (with the acre-year key from EB-01) and correct
  the documentation that names `programStackingAllowed`.
- **Positive regression:** carbon and biodiversity on the same field-year returns `PROGRAM_CONFLICT`.
- **Negative regression:** the same program on a different field is allowed.

---

## EB-09 - `cropId` is an unverified caller label (Low)

- **Location:** `advanced-systems.ts:1967-1975`; `ecosystem-markets.ts:107-118`.
- **Why it matters:** the crop is checked only against the program's list, never against the field's stand or history; it has no economic effect but is persisted as evidence.
- **Fix:** derive the crop from the field or reject a crop not grown there.
- **Positive regression:** a pumpkin field enrolls as pumpkin.
- **Negative regression:** a crop absent from the field is rejected.

---

## EB-10 - NAV valuation quirks (Low)

- **Location:** `ecosystem-markets.ts#ecosystemNavCents` (`:773-782`);
  `scoring.ts:941-942`, `:1023`.
- **Why it matters:** the NAV bucket subtracts the already-expensed registry fee (understating interim NAV), and `pendingClawbackCents` is reported but not netted.
- **Fix:** value the bucket gross and net the pending clawback, or document both as deliberate haircuts.
- **Positive regression:** NAV equals settlement value minus pending clawback.
- **Negative regression:** after settlement the bucket is zero and cash holds the payment.

---

## EB-11 - Manual settlement stamps only a free-text note (Low)

- **Location:** `advanced-systems.ts:2192-2197` versus
  `ecosystem-markets.ts:723-728`.
- **Why it matters:** the manual path writes `note: 'credits settled'` while the Night path writes structured settled fields, so dedupe depends on string text.
- **Fix:** stamp `settledYearIndex`/`settledDay` in the manual tool too.
- **Positive regression:** both paths leave identical settled fields.
- **Negative regression:** a repeated settle still returns `ALREADY_SETTLED`.

---

## EB-12 - Night auto-settlement cannot fire inside a 365-day horizon (Low)

- **Location:** `ecosystem-markets.ts:170`, `:624-636`, `:667-759`.
- **Why it matters:** a record started on day X of year 0 ends on day X of year 1
  (absolute day 365 + X), so no year-0 record expires within a 365-day year-0
  run; in-year payment depends on the manual tool.
- **Fix:** accept the manual path as the in-horizon route (and correct the
  comment), or expire the one-season option at the season boundary.
- **Positive regression:** a one-season record started day 1 auto-settles on day 365.
- **Negative regression:** a 5-year catalog record still expires only at its term end.
