# Findings and fixes: feed disaster aid

Evidence: source-verified. No runtime probe was run.

## F-01 (High) Re-filing replaces the filing and launders the 30-day notice

- Where: `src/farmbench/engine/disaster-aid.ts#recordAidFiling` (`:91-115`); notice check `:393-402`.
- Why it matters: `filedDay` is rewritten to the current day on every re-file, so a late loss becomes timely after the fact.
- Fix: keep the earliest `filedDay` for an event/year (refuse a replacement), or validate documents against the original filing only.
- Positive regression: first filing inside 30 days is accepted.
- Negative regression: a re-file after day 31 keeps the original filed day and returns `LATE_NOTICE`.

## F-02 (High) Cross-field cap and dedupe bypass

- Where: `src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey` (`:163-169`); `disasterAidDedupeKey` used at `src/farmbench/tools/registry/disaster-aid.ts:250-255`.
- Why it matters: both keys include the optional `fieldId` while the filing is per event/year, so one event can be claimed once per field id.
- Fix: key the event-level cap/dedupe on `eventId:yearIndex` and use `fieldId` only for attribution inside one capped total.
- Positive regression: two fields on one event share one cap.
- Negative regression: a second claim under another field returns `ALREADY_FILED` or `RECOVERY_CAP_EXCEEDED`.

## F-03 (Low) Lag is silently shortened late in the year

- Where: `src/farmbench/engine/disaster-aid.ts:524`.
- Fix: compute `dueYearIndex`/`dueDay` from the unclamped absolute day so the 45-day lag is exact across the year boundary.
- Positive regression: a day-350 claim is due 45 days later in the next year.
- Negative regression: the due date never precedes the filed day.

## F-04 (Medium) Filing and claim document sets disagree; status hides active events

- Where: `src/farmbench/tools/registry/logistics.ts:2226-2234`; `src/farmbench/engine/disaster-aid.ts:156-160`, `:271-284`.
- Why it matters: filing demands all three documents for either kind, the claim only needs the kind-specific pair, and `disasterAidStatus` hides events with no complete filing.
- Fix: require `aidRequiredDocuments(kind)` at filing and have status list every active event with its missing documents and notice deadline.
- Positive regression: a grazing filing needs only `pasture_records` + `loss_evidence`.
- Negative regression: an active event without a filing appears in status with `enablingTool`.

## F-05 (Medium) Loss acreage is caller-declared

- Where: `src/farmbench/tools/registry/logistics.ts:2170`, `:2202-2205`; `src/farmbench/engine/disaster-aid.ts:141-145`.
- Fix: derive acres from the event's affected field/pasture area, as `farmAcreageForAid` does farm-wide, or require a field id and cap at that field.
- Positive regression: filing acres equal the affected field acres.
- Negative regression: a filing for more than the affected acres returns `INVALID_ACRES`.

## F-06 (Low) Status cap uses filed acres, claim uses verified acres

- Where: `src/farmbench/engine/disaster-aid.ts:301` versus `:485`.
- Fix: report the cap from the same verified acreage the claim uses.
- Positive regression: status cap equals the claim's `recoveryCapCents`.
- Negative regression: a smaller claim does not report a larger cap.
