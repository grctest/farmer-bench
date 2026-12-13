# Findings and fixes - `grazing_disaster`

Severity counts: **Critical 0 - High 1 - Medium 4 - Low 4** (9 findings).
Every finding is source-verified. No runtime probe was performed; regression
scenarios are proposed, not executed.

---

## GD-01 - A second filing replaces the first and can launder the 30-day notice (High)

- **Location:** `disaster-aid.ts#recordAidFiling` (`:89-114`);
  `registry/logistics.ts#file_disaster_aid_documents` (`:2148-2246`);
  notice check `disaster-aid.ts:394-403`.
- **Why it matters:** the filing for an event and year is filtered out and replaced on each filing call, so `lossDay`, `filedDay`, `acres` and `documents` are caller-mutable after the fact. Moving `lossDay` later (within the event window and not into the future) shrinks the loss-to-filed gap and can make a late loss timely. The notice is also not checked at filing.
- **Fix:** make filings append-only and refuse a second filing for the same event and year; enforce `claimNoticeMet` in `file_disaster_aid_documents`.
- **Positive regression:** re-filing returns `ALREADY_FILED` and the stored loss day is unchanged.
- **Negative regression:** a day-45 report of a day-1 loss is rejected at filing with the notice deadline.

---

## GD-02 - Recovery cap can be bypassed across buckets and by later insurance (Medium)

- **Location:** `disaster-aid.ts:161-168`, `:170-221`, `:475-499`;
  `registry/disaster-aid.ts:71-79`, `:250-263`.
- **Why it matters:** the recovery key includes the field id or `farm`, so a farm-wide claim and a field claim for the same event have separate caps and dedupe buckets. In addition, only *already settled* insurance is subtracted, so aid claimed before a crop-insurance indemnity settles can still be followed by the full indemnity for the same loss. The pool bounds total aid, but the per-event recovery ceiling is not a true ceiling.
- **Fix:** key the cap on the event (across buckets) and reserve or reconcile against pending insurance claims for the event and field, or re-check the cap when insurance settles.
- **Positive regression:** after feed aid consumes the event cap, a grazing claim is denied.
- **Negative regression:** an insurance indemnity that settles after aid still leaves total recovery within the cap (or triggers a reconciliation notice).

---

## GD-03 - The 45-day lag is clamped to day 365 (Medium)

- **Location:** `disaster-aid.ts:525`; `registry/disaster-aid.ts:281-283`.
- **Why it matters:** `dueDay = min(365, reportedDay + 45)`, so late-season claims are paid early (25 days at day 340, 0 at day 365).
- **Fix:** roll the due day into the next year instead of clamping.
- **Positive regression:** a day-340 claim is due day 20 of the next year.
- **Negative regression:** a mid-season claim is still due exactly 45 days later.

---

## GD-04 - Document ids are self-attested strings (Medium)

- **Location:** `registry/logistics.ts:2176-2192`; `disaster-aid.ts:46-50`, `:404-419`.
- **Why it matters:** `pasture_records` and `loss_evidence` are accepted as caller strings with no backing state artifact, and the claim treats the filing as verified. Nothing prevents an agent from filing them without any pasture or loss record existing.
- **Fix:** bind the document ids to state evidence (e.g. a pasture/forage record for the field, an event-linked loss record), as the FSA document route does for acreage reports.
- **Positive regression:** a filing with a real pasture record and event-linked loss evidence is accepted.
- **Negative regression:** a filing naming documents with no backing state is rejected.

---

## GD-05 - `get_disaster_aid_status` hides active events until a complete filing exists (Medium)

- **Location:** `disaster-aid.ts#disasterAidStatus` (`:255-322`), especially `:278-284`.
- **Why it matters:** the pre-filing status surface omits events without a complete filing, so the agent cannot discover the event that would let it start the filing or see the notice deadline in advance.
- **Fix:** list every active eligible event with `filed: false`, required documents, the notice deadline and `enablingTool: file_disaster_aid_documents`.
- **Positive regression:** an active drought with no filing appears with documents and deadline.
- **Negative regression:** an event outside its window is not listed.

---

## GD-06 - Grazing filing requires the feed document (Low)

- **Location:** `registry/logistics.ts:2183-2192`; `disaster-aid.ts:56-58`, `:223-228`.
- **Why it matters:** the filing tool requires all three documents for both kinds, so a grazing filer must supply `feed_inventory`, which the grazing claim does not use.
- **Fix:** make the filing tool kind-aware and require `aidRequiredDocuments(kind)`.
- **Positive regression:** grazing filing with pasture records and loss evidence is accepted.
- **Negative regression:** a filing without `pasture_records` is still rejected.

---

## GD-07 - The scheduled receipt records the raw caller acres (Low)

- **Location:** `registry/disaster-aid.ts:302-314`.
- **Why it matters:** `quantity` is the raw `acres` argument while the amount comes from verified filing acres, so the scheduled record disagrees with the payment.
- **Fix:** use `verifiedAcres`.
- **Positive regression:** scheduled quantity equals filed acres.
- **Negative regression:** the payment amount is unchanged.

---

## GD-08 - Aid triggers are an id allowlist that omits a catalog drought event (Low)

- **Location:** `disaster-aid.ts#FORAGE_DISASTER_EVENTS` (`:12-19`) versus
  `src/farmbench/catalog/data/events/events.json`.
- **Why it matters:** the catalog contains `severe_drought` and other drought-like events, but only the exact ids in the allowlist qualify. A farm hit by `severe_drought` cannot use forage disaster aid, and the check is by id string rather than by the event's effect on pasture.
- **Fix:** derive qualifying events from a catalog tag/effect (e.g. forage-impact) instead of an id allowlist, or add the missing ids deliberately.
- **Positive regression:** a severe-drought event qualifies.
- **Negative regression:** an unrelated event (e.g. price spike) still does not.

---

## GD-09 - Rate and pool exist twice, and the pool key is not the definition id (Low)

- **Location:** `registry/programs.ts:107-119`; `disaster-aid.ts:22-40`;
  pool key `${kind}_disaster` at `registry/disaster-aid.ts:161-165`.
- **Why it matters:** the definition copies the rate and pool from the aid tables, and the pool is keyed by `${kind}_disaster` while the status helper derives it from kind `grazing`. A calibration change in one table would not reach the other.
- **Fix:** import the constants into one definition and derive the pool key with one helper.
- **Positive regression:** a single source for rate and pool.
- **Negative regression:** the status and claim still read the same pool after the refactor.
