# Findings and fixes - `eqip`

Severity counts: **Critical 0 - High 1 - Medium 3 - Low 3** (7 findings).
Every finding is source-verified. No runtime probe was performed; regression
scenarios are proposed, not executed.

---

## EQ-03 - Preapproval can be obtained after the practice work (High)

- **Location:** `registry/programs.ts#apply_eqip_preapproval` (`:1402-1507`);
  claim guard `registry/programs.ts:897-909`.
- **Why it matters:** the preapproval marker carries no day and the preapproval
  tool never inspects completed work orders. The claim only rejects when
  completed work exists **and no** preapproval exists. An agent can finish a
  work order, then request preapproval, then claim - the documented
  "approval before practice" gate is bypassed by sequencing, and
  `PRACTICE_BEFORE_APPROVAL` is reachable only if the agent applies before ever
  preapproving.
- **Fix:** stamp the preapproval with its day and reject at claim time when any
  completed work order on the field finished before that day (or refuse
  preapproval when completed work already exists, with `PRACTICE_BEFORE_APPROVAL`).
- **Positive regression:** preapproval on day 10 followed by work on day 20 pays.
- **Negative regression:** work on day 20 followed by preapproval on day 25 is
  rejected with `PRACTICE_BEFORE_APPROVAL`.

---

## EQ-02 - Cost basis is over-broad and shareable across practices (Medium)

- **Location:** `registry/programs.ts#resolveEqipCostBasis` (`:401-437`);
  `#eqipWorkOrderCostCents` (`:362-382`); duplicate guard `:292-307`, `:940-960`.
- **Why it matters:** the preferred `program_practice_cost:` basis has no
  writer in source, so the basis is either the sum of expense debits from
  **every** completed work order on the field (any operation) or a synthesized
  `acres x 3,800c`. The duplicate guard is per field and practice, so the same
  work-order expense total can back several preapproved practices, each paid up
  to the per-acre cap, bounded only by the 45,000,000c pool. The share is thus
  not reliably tied to an actual practice cost.
- **Fix:** bind work-order costs to the preapproved practice (operation or
  practice id on the order), write the practice-cost marker from a real
  practice-cost tool, and make the fallback non-payable or cap it at a small
  fraction. Track the cost basis consumed per field-year.
- **Positive regression:** a completed cover-crop order funds a cover-crop claim
  once, and a second practice claim on the same cost is refused.
- **Negative regression:** a planting order's expenses do not justify a
  cover-crop claim.

---

## EQ-04 - `allocateExtendedPrograms` is not the live allocation path (Medium)

- **Location:** `programs.ts#allocateExtendedPrograms` (`:646-678`);
  live path `registry/programs.ts:995-1019`.
- **Why it matters:** the prompt names allocation as the authority that must
  agree with what is paid, but the helper has no production caller (public
  re-exports only). The live handler evaluates one application against the
  remaining pool, so there is no queueing, priority or stable-input-order
  allocation as the helper implements.
- **Fix:** route EQIP claims through `allocateExtendedPrograms`, or delete the
  helper and document that claims are first-come against the pool.
- **Positive regression:** two competing claims consume the pool in the
  documented order.
- **Negative regression:** a claim beyond the pool is `FUNDS_EXHAUSTED`.

---

## EQ-05 - The named service-factor authority has no EQIP caller (Medium)

- **Location:** `engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`
  (`:227-270`); EQIP handler `registry/programs.ts:788-1151`.
- **Why it matters:** the implementation notes say this is the state-derived
  service authority for practice condition, but it is only called inside its own
  module. EQIP practice condition is judged from completed work orders and
  expenses, not from infrastructure service state.
- **Fix:** either consume the service factor in practice eligibility or remove
  the claim from the notes and document the actual authority.
- **Positive regression:** a field with poor infrastructure service yields a
  reduced or refused practice condition.
- **Negative regression:** a well-serviced field is unaffected.

---

## EQ-01 - Rate, lag and contract presentation diverge (Low)

- **Location:** `calibrated-finance.ts:339-344`, `:350-358`;
  `registry/programs.ts:147`.
- **Why it matters:** the rate band is 3,400-4,200c/acre but only the midpoint
  is used; the lag helper returns the midpoint 90 days and has no caller while
  the live lag is the minimum 60; and the 3-year contract is never persisted.
  Readers see band values that no path applies.
- **Fix:** publish the exact applied rate and lag (or apply the band explicitly),
  and persist or remove the contract term.
- **Positive regression:** the reported rate/lag equal the values in the claim result.
- **Negative regression:** a calibration change to the band midpoint changes both the cap and the report.

---

## EQ-06 - Conservation gate only considers `crp_planting` (Low)

- **Location:** `registry/programs.ts:990-994`.
- **Why it matters:** other compliance violations (spray stops, manure plans, application records) do not block EQIP even though it is a conservation program.
- **Fix:** feed all persisted compliance violations, or a defined conservation subset, into the conservation gate.
- **Positive regression:** a farm with an open spray-stop violation is refused EQIP with `CONSERVATION_NONCOMPLIANCE`.
- **Negative regression:** a clean farm is unaffected.

---

## EQ-07 - Preapproval accepts any practice string and never expires in-year (Low)

- **Location:** `registry/programs.ts:1432-1442`.
- **Why it matters:** there is no catalog of EQIP practices, so a typo or an invented practice can be preapproved and then claimed; the marker is year-scoped but has no day or expiry, so it stays valid after the day-336 EQIP deadline.
- **Fix:** validate the practice against a catalog list and stamp an expiry or the deadline day.
- **Positive regression:** an unknown practice is rejected with the known list.
- **Negative regression:** a valid practice still preapproves.
