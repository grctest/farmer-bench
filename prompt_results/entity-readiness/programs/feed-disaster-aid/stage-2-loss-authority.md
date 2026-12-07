# Stage 2 - Loss authority

**Verdict: Partially functional.**

`evaluateDisasterAid` requires a qualifying active event on the claimed loss day and
derives acreage from a state-backed filing, so a self-attested loss is not enough. But
the "loss" itself is only event presence: there is no forage-loss magnitude tied to the
event, and the acreage cap is the farm's total field+pasture acreage rather than a
pasture/forage figure.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | `FORAGE_DISASTER_EVENTS` | `disaster-aid.ts:11-19` | source-verified |
| Executed | event must cover the loss day | `disaster-aid.ts:121-153`, `:365-373` | source-verified |
| Executed | state-backed filing required | `disaster-aid.ts:403-456` | source-verified |
| Executed | filing loss day and acres must match the claim | `disaster-aid.ts:420-432` | source-verified |
| Effective | acre cap from fields + pastureAcres | `disaster-aid.ts:110-119`; used `:423`, `:438`, `:2150` | source-verified |
| Effective | no event severity / forage loss input | `disaster-aid.ts:355-373` (only `disasterEventActiveOnDay`) | source-verified |
| Observable | `NO_FILING` -> `NO_LOSS_RECORD` with enabling tool | `disaster-aid.ts:120-134`, `:179-193` | source-verified |

## Trace

- **Public tool/action**: `claim_disaster_aid`; filing via
  `file_disaster_aid_documents`.
- **Handler**: reads the filing with `aidFilingFor` (`disaster-aid.ts:120`) and passes
  filing-derived loss day/acres (`disaster-aid.ts:135-171`).
- **Engine mutation**: `evaluateDisasterAid` returns a decision; the tool posts a
  receivable and schedules a grant (`disaster-aid.ts:249-299`).
- **Scheduler/Night**: `grantReceiptsNight` (`transfers-night.ts:224-287`).
- **Persisted state**: `extendedSystems.aidFilings` (`disaster-aid.ts:69-108`),
  `programsState.funds` (pool + recovery keys).
- **Observation**: decision codes; `get_disaster_aid_status`.
- **Ledger/NAV**: `receivables` debit / `gov_payments` credit at approval; cash on due day.

## Notes

`farmAcreageForAid` sums every field's `acres` plus `pastureAcres`
(`disaster-aid.ts:110-119`), so a feed claim can be sized against cropland, not only
pasture. Because `evaluateDisasterAid` only checks that *some* listed event is active,
a drought or heat wave with no recorded forage damage is sufficient.
