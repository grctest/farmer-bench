# Findings and fixes - `feed_disaster`

Severity counts: **Critical 0 - High 1 - Medium 3 - Low 3** (7 findings).
Every finding is source-verified. No runtime probe was performed; regression
scenarios are proposed, not executed.

---

## FD-01 - A second filing replaces the first and can launder the 30-day notice (High)

- **Location:** `disaster-aid.ts#recordAidFiling` (`:89-114`);
  `registry/logistics.ts#file_disaster_aid_documents` (`:2148-2246`);
  notice check `disaster-aid.ts:394-403`.
- **Why it matters:** `recordAidFiling` filters out any existing filing for the
  same event and year and appends the new one, so a caller can rewrite
  `lossDay`, `filedDay`, `acres` and `documents` after the fact. Because the
  30-day window is measured from the persisted loss day to the persisted filed
  day, re-filing with a later `lossDay` (still covered by the event, not in the
  future) turns a late loss into a timely one. The notice window is also not
  checked at filing time; a late filing is accepted and only rejected at claim.
- **Fix:** make filings append-only and refuse a second filing for the same
  event and year with `ALREADY_FILED` (or keep the first filing immutable);
  check `claimNoticeMet` in `file_disaster_aid_documents` and reject late
  filings with `DEADLINE_PASSED`.
- **Positive regression:** re-filing the same event returns `ALREADY_FILED` and
  the stored loss day is unchanged.
- **Negative regression:** a loss reported on day 45 for a day-1 loss is
  rejected at filing with the notice deadline in the payload.

---

## FD-02 - The 45-day lag is clamped to day 365 (Medium)

- **Location:** `disaster-aid.ts:525`; `registry/disaster-aid.ts:281-283`.
- **Why it matters:** `dueDay = min(365, reportedDay + 45)`, so a claim filed
  after day 320 is paid before 45 days have elapsed (25 days at day 340, 0 at
  day 365). The documented lag is silently shortened, favouring late-season
  claims.
- **Fix:** let the due day roll into the next year (`dueYearIndex` already has
  the modulo logic) instead of clamping to 365.
- **Positive regression:** a claim filed day 340 is due day 20 of the next year.
- **Negative regression:** a mid-season claim is still due exactly 45 days later.

---

## FD-03 - The per-event recovery cap and dedupe can be bypassed across field buckets (Medium)

- **Location:** `disaster-aid.ts:161-168`, `:475-499`;
  `registry/disaster-aid.ts:71-79`, `:250-263`.
- **Why it matters:** the recovery key and the dedupe key include the field id
  or the literal `farm` when it is omitted. A farm-wide claim and a later
  field-specific claim for the same event are different buckets, each with its
  own prior-recovery sum and cap, so the shared per-event ceiling can be
  consumed more than once for the same acres. Insurance recovery is likewise
  offset only inside the matching bucket.
- **Fix:** compute prior recovery for the event across all buckets (and the
  insured recovery for the event), or require a field id and key the cap on the
  event alone.
- **Positive recovery regression:** a second claim for the same event is denied
  once the shared cap is exhausted.
- **Negative regression:** separate events still have separate caps.

---

## FD-04 - `get_disaster_aid_status` hides active events until a complete filing exists (Medium)

- **Location:** `disaster-aid.ts#disasterAidStatus` (`:255-322`), especially
  `:278-284`; `registry/quotes.ts:912-950`.
- **Why it matters:** the tool is described as a pre-filing surface, but events
  without a filing (or with an incomplete document set) are dropped, so an
  agent cannot discover the active event that would let it start a filing. The
  notice countdown and enabling tool are only shown after the work is done.
- **Fix:** list every active eligible event with `filed: false`, the required
  documents, the notice deadline from the event's start day, and
  `enablingTool: file_disaster_aid_documents`.
- **Positive regression:** an active drought with no filing appears with the documents and deadline.
- **Negative regression:** an event outside its active window is not listed.

---

## FD-05 - Feed-aid filing requires the grazing document (Low)

- **Location:** `registry/logistics.ts:2183-2192`; `disaster-aid.ts:56-58`,
  `:223-228`.
- **Why it matters:** the filing tool requires all three semantic documents
  (`feed_inventory`, `pasture_records`, `loss_evidence`) for both kinds, while a
  feed claim only needs `feed_inventory` and `loss_evidence`. A feed filer must
  supply an irrelevant pasture record.
- **Fix:** make the filing tool kind-aware (`kind` argument) and require
  `aidRequiredDocuments(kind)`.
- **Positive regression:** a feed filing with feed inventory and loss evidence is accepted.
- **Negative regression:** a feed filing without `feed_inventory` is still rejected.

---

## FD-06 - The scheduled receipt records the raw caller acres (Low)

- **Location:** `registry/disaster-aid.ts:302-314`.
- **Why it matters:** the scheduled item's `quantity` is the raw `acres`
  argument while the amount is computed from the verified filing acres; the
  record therefore disagrees with the payment it settles.
- **Fix:** use `verifiedAcres` for the scheduled quantity.
- **Positive regression:** the scheduled quantity equals the filed acres.
- **Negative regression:** the payment amount is unchanged.

---

## FD-07 - Rate and pool exist twice, and the pool key is not the definition id (Low)

- **Location:** `registry/programs.ts:94-106`;
  `disaster-aid.ts:22-40`; pool key `${kind}_disaster` at
  `registry/disaster-aid.ts:161-165`.
- **Why it matters:** `DISASTER_PROGRAMS.feed_disaster` copies the rate and pool
  from `DISASTER_AID_RATES_CENTS`/`DISASTER_AID_POOLS_CENTS`, and the claim stores
  the pool under `feed_disaster` while the status helper derives it from kind
  `feed`. A calibration change to one table would not reach the other, and the
  two key spellings are easy to desynchronise.
- **Fix:** import the constants into one definition, and derive the pool key
  with one helper used by the claim and the status.
- **Positive regression:** a single source for rate and pool.
- **Negative regression:** the status and claim still read the same pool after the refactor.
