# Aid and insurance

Disaster aid, crop-loss notice and insurance windows are implemented as real gates with distinct rejection codes.

- **S** `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (`:147`) checks event linkage, a 30-day notice clock, filed documents and an acre cap, returning a 45-day `dueDay`; input shape at `:117`. `src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries` exposes `claim_disaster_aid`.
- **R** direct engine call with an unlinked event id → `{eligible:false, code:'UNLINKED_EVENT', paymentCents:0, dueDay:10}`; the helper also enforces `LATE_NOTICE`, `MISSING_DOCUMENT`, `UNVERIFIED_DOCUMENT`, `INVALID_ACRES` and `FUNDS_EXHAUSTED` by source inspection.
- **S** crop-loss notice has a 72-hour window and a Dec-10 cutoff through `rmaClaimTimeliness` in `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice`; `lat.md/information-programs.md#Insurance` documents it. Non-crop recovery is capped by `coinsurancePayoutCents`/`maxRecoveryCents`, so caller-minted losses are rejected (**STALE** earlier RF-17).
- **S / finding** two aid paths remain (`apply_grant` programmes vs `claim_disaster_aid`) with different prerequisites; `UNLINKED_EVENT`/`INVALID_ACRES` collapse to `VALIDATION_ERROR` at the tool boundary. Finding EF-4 (Medium): unify on one `DisasterAidPolicy`, dedupe per `(eventId,fieldId,yearIndex)` and return distinct codes.

Verdict: the gates work; path divergence and generic codes remain.
