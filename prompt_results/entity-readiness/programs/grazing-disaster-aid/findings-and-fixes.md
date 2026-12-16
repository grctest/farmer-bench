# Findings and fixes: grazing disaster aid

Evidence: source-verified. No runtime probe was run.

## F-01 (Medium) One event can pay both feed and grazing aid

- Where: `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` (`:13-20`); dedupe key `:250-255`.
- Why it matters: the event allowlist does not distinguish kinds and the dedupe key includes `kind`, so one drought can be claimed twice from two pools.
- Fix: map each event id to supported aid kinds (or make the dedupe key event/field/year only and share one cap).
- Positive regression: a drought event supports the documented kind.
- Negative regression: a second claim under the other kind returns `ALREADY_FILED`.

## F-02 (Medium) Document ids are self-attested

- Where: `src/farmbench/tools/registry/logistics.ts:2188-2196`, `:2226-2234`.
- Why it matters: `pasture_records` can be filed with no pasture or grazing record in state.
- Fix: resolve each document id to persisted evidence (grazing records, pasture condition, loss event) before recording the filing.
- Positive regression: a filing backed by a real grazing record succeeds.
- Negative regression: `pasture_records` with no grazing record returns `MISSING_DOCUMENT`/`UNVERIFIED_DOCUMENT`.

## F-03 (Low) Filing demands the feed document for grazing claims

- Where: `src/farmbench/tools/registry/logistics.ts:2226-2234`.
- Fix: require `aidRequiredDocuments(kind)` at filing.
- Positive regression: grazing files `pasture_records` + `loss_evidence`.
- Negative regression: a grazing filing without `pasture_records` is refused.

## F-04 (High) Re-filing launders the 30-day notice

- Where: `src/farmbench/engine/disaster-aid.ts#recordAidFiling` (`:91-115`); notice check `:393-402`.
- Fix: keep the earliest `filedDay` for an event/year and refuse replacement.
- Positive regression: an on-time filing is accepted.
- Negative regression: re-filing after the window still returns `LATE_NOTICE`.

## F-05 (Low) Lag clamped at day 365

- Where: `src/farmbench/engine/disaster-aid.ts:524`.
- Fix: compute the due date from the absolute day so the 45-day lag crosses the year boundary exactly.
- Positive regression: a day-350 claim is due 45 days later in the next year.
- Negative regression: the due date is never before the filed day.

## F-06 (High) Recovery cap bypassed across buckets and by later insurance

- Where: `src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey` (`:163-169`); `disasterAidDedupeKey` (`tools/registry/disaster-aid.ts:250-255`); `insuredRecoveryCentsForEvent` (`:171-197`).
- Why it matters: per-field and per-kind keys give fresh caps for one event, and insurance settled after the claim is not subtracted.
- Fix: cap on `eventId:yearIndex`, and reconcile insurance settlements against prior aid (a recovery ledger that both aid and insurance write).
- Positive regression: feed + grazing + indemnity for one event never exceed one cap.
- Negative regression: a second claim returns `RECOVERY_CAP_EXCEEDED`.

## F-07 (Low) Status cap uses filed acres, claim uses verified acres

- Where: `src/farmbench/engine/disaster-aid.ts:301` vs `:485`.
- Fix: use the same verified acreage in the readout.
- Positive regression: status cap equals the claim cap.
- Negative regression: a smaller claim cannot report a larger cap.
