# Stage 2: Loss authority

Verdict: **Partial** · Evidence class: **source-verified**

Question: does `evaluateDisasterAid` require a qualifying event and farm acreage from state, not a self-attested loss?

## Evidence matrix

| Gate | Status | Evidence | Symbol | Evidence class |
|---|---|---|---|---|
| Exposed | Pass | Filing tool anchors `eventId`, `lossDay`, `acres`, `documents`; claim tool requires `kind`/`eventId` | `logistics.ts:2167-2257`; `disaster-aid.ts:85-119` | source-verified |
| Reachable | Pass | A claim with no persisted filing returns `NO_LOSS_RECORD` naming `file_disaster_aid_documents` | `disaster-aid.ts:120-135`, `:188-202` | source-verified |
| Executed | Pass | `evaluateDisasterAid` reads `aidFilingFor(...)` and overrides caller loss/reported days | `disaster-aid.ts#evaluateDisasterAid` (`:392-394`); `aidFilingFor` (`:79-88`) | source-verified |
| Effective | Partial | Loss day, filed day, documents and acres all come from the filing; but the filing's `acres` is caller-declared at filing time, bounded only by total farm acreage | `disaster-aid.ts:393-394`, `:454-467`; `logistics.ts:2184`, `:2209-2215` | source-verified |
| Observable | Pass | `UNLINKED_EVENT`, `INVALID_LOSS`, `INVALID_ACRES`, `MISSING_DOCUMENT`, `UNVERIFIED_DOCUMENT`, `NO_FILING` codes | `disaster-aid.ts:401-490` | source-verified |
| Settled | Pass | No posting on any refusal path | `disaster-aid.ts:188-247` (early returns, no ledger mutation) | source-verified |
| Repeatable | Pass | Filings bounded to 24 entries; re-file keeps the earliest filed day | `disaster-aid.ts:119-125`, `:101-118` | source-verified |

## Complete trace

| Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| `file_disaster_aid_documents` | logistics `invoke` | `extendedSystems.aidFilings` append/replace | n/a | `get_disaster_aid_status`, observation `disaster.events[].filed/acres` | none | `src/farmbench/tools/registry/logistics.ts:2176-2255`; `disaster-aid.ts#recordAidFiling` (`:91-130`) | source-verified |
| `claim_disaster_aid` | disaster-aid `invoke` | none on refusal; ledger + state on success | `grantReceiptsNight` | `NO_LOSS_RECORD` / `UNLINKED_EVENT` / `INVALID_LOSS` | none on refusal | `src/farmbench/tools/registry/disaster-aid.ts:110-247` | source-verified |
| `get_disaster_aid_status` | quotes `invoke` | none | n/a | filed acres, loss day, cap, notice days | none | `src/farmbench/tools/registry/quotes.ts:912-945` | source-verified |

## Trace and notes

- A claim cannot self-attest a loss. `claim_disaster_aid` first requires `aidFilingFor(state, eventId, yearIndex)` (`disaster-aid.ts:120`), then passes `verifiedLossDay = filing.lossDay` (`:138`) and `verifiedDocuments = filing.documents` (`:144-146`) into `evaluateDisasterAid`; caller `lossDay` and `filedDocuments` are echoed in `ignoredArgs` (`:147-153`). `evaluateDisasterAid` independently re-reads the filing (`:392-394`).
- Event authority: `disasterEventActiveOnDay` → `eventCoversLossDay` (`disaster-aid.ts:169-175`, `:143-166`) requires an `events` row for `eventId`/`yearIndex`, membership in `FORAGE_DISASTER_EVENTS` (`:13-20`), and that the persisted `startTick`/`expiresAtTick` window covers the loss day. The filing tool applies the same gate (`logistics.ts:2216-2226`). A loss day later than the clock is refused (`:2199`, `:398-400`).
- Acreage authority in the claim: `verifiedAcres = min(caller acres, filing.acres, field.acres)` (`disaster-aid.ts:139-143`) and `evaluateDisasterAid` refuses when `input.acres !== filing.acres` or exceeds `farmAcreageForAid(state)` (`:454-458`, `:468-481`). `farmAcreageForAid` sums persisted field and pasture acres (`:133-141`).
- **F-01 (Medium, open):** the filing's `acres` itself is still caller-declared (`logistics.ts:2184`) and is checked only against total farm acreage (`:2209-2215`), not against the affected field/pasture or the event's loss footprint. The claim then trusts `filing.acres` (`disaster-aid.ts:454-458`). With the authoritative 12,000c/acre feed rate and 3,000,000c pool, a single 250-acre declaration can exhaust the whole pool (**source-verified arithmetic**). This leaves the "acreage from state" half of this gate partial.
- Prior F-05 (self-attested loss at claim time) is resolved: caller loss day/documents/acres are now hints verified against the persisted filing. What remains is the filing-time acreage declaration above.
