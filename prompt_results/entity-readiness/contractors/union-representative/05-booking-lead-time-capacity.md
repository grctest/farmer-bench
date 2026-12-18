# Stage 5 - Booking, lead time and capacity

**Stage question (section 3.5):** verify `requestConsultation` creates one trackable consultation, `advanceConsultationNight` counts down to ready on the next night, and duplicate requests or idempotency keys cannot double-book or double-bill. Check integer day arithmetic and unique IDs.

**Fixed context:** seed `contractors-union-representative`; ruleset `realism_v1`; opening `buildStartingState(loadCatalogBundle())`; horizon 365 days. Source-only; runtime **not re-probed**.

## Evidence matrix

| Gate | Check | Evidence | Class |
|---|---|---|---|
| Executed | One record per request | `requestConsultation` builds exactly one `ConsultationRecord` and returns `[...retained, record]` (`consultation.ts` :507-547) | source-verified |
| Executed | Trackable id | `id = CONSULT-<year>-<day>-<suffix>`, returned as `data.id` and echoed by both tools (`consultation.ts` :503-508, :581-585; `registry/consultation.ts` :195-203, :393-403) | source-verified |
| Executed | Countdown to ready | `advanceConsultationNight` skips records with a suggestion or `now < arrival`; otherwise resolves them in the same Night (`consultation.ts` :605-712) | source-verified |
| Reachable | Duplicate request key | `requestKey` is checked against retained records first and returns `DUPLICATE_CONSULT` with `{requestKey, specialistId}` (`consultation.ts` :417-427) | source-verified |
| Reachable | Duplicate identical brief | Same specialist+topic+brief within `DUPLICATE_BRIEF_WINDOW_DAYS` (90) returns `DUPLICATE_CONSULT` with the existing `{id}` (:429-448) | source-verified |
| Reachable | Caps | Shared 24/year and 6/specialist/year return `RECORD_CAP_EXCEEDED` before any posting (:451-462) | source-verified |
| Reachable | Retention cap | `pruneResolvedForRetention` makes room by retiring resolved records; if all retained are unresolved the call is rejected before posting (:327-364, :499-502) | source-verified |
| Settled | No double bill | The dedupe checks run before `postLedgerEntry`; the ledger post happens once in the accepted branch (:523-539). The dispatcher also caches by call id + content hash within a phase (`dispatcher.ts` per `lat.md/tools.md#Dispatcher sessions`) | source-verified |
| Settled | Integer arithmetic | `addInfoDays` works on integer `yearIndex*365 + day - 1 + days` and rejects non-integers/negatives (`info-state.ts` :320-329); `feeCents` is `Math.round` of an integer fee (:471-474) | source-verified |
| Exposed | Unique IDs | Suffix starts at `retained.length` and skips used ids (:503-506); `assertConsultationState` asserts unique ids (`invariants-extra.ts` :1571-1574) | source-verified; the suffix is not a persisted monotonic sequence (UR-11) |

## Complete trace

- **Public tool:** `consult_union_rep` (`registry/consultation.ts` :358-412), `manage_consultation action=request` (:59-209), `request_consultation` alias (:427-444).
- **Registration/availability:** `TOOL_REGISTRY` (`registry.ts` :844), phase `M/A/E`, no state predicate.
- **Dispatcher:** `invokeToolCore` (`dispatcher.ts` :1084), validation (:1361-1381), idempotency in `invokeToolInternal` (:973-1047).
- **Handler:** `requestConsultation` (`consultation.ts` :367-586).
- **Engine mutation:** append record + fee posting (:507-547).
- **Night caller:** `advanceConsultationNight` (`finance-system.ts` :184).
- **Persisted state/invariants:** `extendedSystems.consultations.requests`; caps and unique ids checked by `assertConsultationState` (`invariants-extra.ts` :1565-1648).
- **Observation/alert:** caps `used/max`, `perSpecialist/maxPerSpecialist`, `lifetimeUsed` (`consultation.ts` :1432-1462).
- **Ledger/NAV:** fee posting; cash from the ledger.
- **Symbols:** `requestConsultation`, `advanceConsultationNight`, `pruneResolvedForRetention`, `MAX_CONSULTATIONS`, `MAX_CONSULTS_PER_SPECIALIST`, `DUPLICATE_BRIEF_WINDOW_DAYS`, `addInfoDays`.

## Reality vs intent

Booking is single-record, trackable and idempotent within its retention window: the same `requestKey` or the same brief cannot charge twice, and the annual/specialist caps reject before posting. Day arithmetic is integer and wraps correctly. Two limits are worth recording:

- `requestKey` dedupe is state-based, not a durable ledger marker. Once the record is cancelled or pruned, the same key can book and charge again. A cancel refunds first, so that is not a mint; a prune after 90+ days is a genuinely new request.
- The id suffix is derived from the retained array length, not a persisted monotonic sequence, so ids are unique among *retained* records but not globally monotonic (UR-11). No current invariant is violated by that, as argued in UR-11.

## Findings

- **UR-11 (Low)** - id generation is not globally monotonic; retention can retire records that still gate a decision.

## Stage verdict

**Pass.** One trackable record, one charge, correct integer day arithmetic and enforceable caps; id/retention edges are Low.
