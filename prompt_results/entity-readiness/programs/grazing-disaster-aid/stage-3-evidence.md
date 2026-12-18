# Stage 3: Evidence

Verdict: **Partial** · Evidence class: **source-verified**

Question: do pasture and acreage records come from state, and can a hand-built document id self-attest the loss?

## Evidence matrix

| Gate | Status | Evidence (current source) | Exact symbol |
|---|---|---|---|
| Exposed — filing path | Pass | `file_disaster_aid_documents` accepts `eventId`, `lossDay`, `acres`, `documents`/`filedDocuments` | `src/farmbench/tools/registry/logistics.ts:2167-2193` |
| Reachable — document id set | Pass | Ids are constrained to `DISASTER_AID_DOCUMENT_IDS` (`feed_inventory`, `pasture_records`, `loss_evidence`); unknown ids are `VALIDATION_ERROR` | `disaster-aid.ts#DISASTER_AID_DOCUMENT_IDS:46-51`; `logistics.ts:2202-2206` |
| Executed — filing is state-backed as a record | Pass | `recordAidFiling` persists an `AidFiling` on `extendedSystems.aidFilings`, bounded to 24 entries | `src/farmbench/engine/disaster-aid.ts#recordAidFiling:90-130` |
| Executed — claim reads the persisted filing | Pass | `aidFilingFor` supplies authoritative loss day, filed day, acres and documents; caller values are `ignoredArgs` | `disaster-aid.ts#aidFilingFor:78-88`; `registry/disaster-aid.ts:138-153` |
| Effective — documents match the filing | Pass | `evaluateDisasterAid` rejects `UNVERIFIED_DOCUMENT` on any added/withheld document and `INVALID_LOSS` when loss day or acres disagree with the filing | `disaster-aid.ts:438-467` |
| Effective — kind-specific documents at claim | Pass | `KIND_DOCUMENTS` maps grazing → `pasture_records` and the claim requires `loss_evidence` + that id | `registry/disaster-aid.ts#KIND_DOCUMENTS:28-31`, `:154-158` |
| Effective — pasture/grazing record in state | **Fail** | No pasture assignment, grazing record or loss artifact is consulted; `pasture_records` is just a string in the caller's `documents` array | `logistics.ts:2185-2245` |
| Effective — acreage from state | **Fail** | `acres` is a caller number at filing, checked only against `farmAcreageForAid(state)` (sum of all field + pasture acres); at claim it is `min(acres, filing.acres, field.acres)` — still caller-originated | `logistics.ts:2184`, `:2209-2215`; `disaster-aid.ts#farmAcreageForAid:132-141`; `registry/disaster-aid.ts:139-143` |
| Observable/specific refusals | Pass | `MISSING_DOCUMENT`, `UNVERIFIED_DOCUMENT`, `INVALID_LOSS`, `INVALID_ACRES`, `NO_LOSS_RECORD` are all registered codes with enabling tools | `disaster-aid.ts:354-367`; `registry/disaster-aid.ts:188-233` |

## Complete trace

- **Public tool:** `file_disaster_aid_documents` (`logistics.ts:2170`) then `claim_disaster_aid` (`registry/disaster-aid.ts:85`).
- **Handler:** the filing tool validates id membership and event coverage, then calls `recordAidFiling` (`logistics.ts:2237-2254`). The claim tool rebuilds `verifiedDocuments = filing.documents`, so document equality is guaranteed by construction (`registry/disaster-aid.ts:144-146`).
- **Mutation:** `AidFiling` on `extendedSystems.aidFilings`; no pasture or field record is read or written.
- **Night caller:** none for the filing itself; the resulting scheduled grant is settled by `grantReceiptsNight` (`transfers-night.ts:260`).
- **Observation:** `get_disaster_aid_status` publishes the filing's documents and required documents (`quotes.ts:926-941`); pasture condition is a separate read through `grazingReserveView` (`lat.md/environmental-systems.md#Predation and wildlife environment reads`) and is never joined to the aid claim.
- **Ledger effect:** none on evidence refusal; on success the same single receivable/receipt pair as stage 1.
- **Evidence class:** source-verified; the absence of a state lookup is verified by reading the whole filing handler.

## Notes

- **Still open (GD-H2, High):** document ids self-attest. A caller can file `pasture_records` + `loss_evidence` on a farm with no pasture assignment and no recorded loss, and the claim path will treat both as verified state because it only compares the claim's echoed documents to the stored strings.
- **Still open (GD-H3, High):** acres are caller-declared. `farmAcreageForAid` is a ceiling over *all* acreage, not the grazing/pasture acreage the program is meant to insure, so a caller can price a non-pasture drought loss at the grazing rate.
- **Still open (GD-L1, Low):** the filing tool has no `kind` argument and requires all three ids (`REQUIRED_AID_DOCUMENTS`, `logistics.ts:2227-2236`), so a grazing filing must also carry `feed_inventory`. This is the "feed document required for grazing" caveat and is unchanged in current source.
- **Resolved since prior audit:** none in this stage; all three evidence caveats re-verified as open.

Findings: GD-H2, GD-H3, GD-L1.
