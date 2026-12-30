# Evidence

## Scope

Pasture and acreage records come from state; a hand-built document id cannot
self-attest the loss.

## Complete trace

| Trace element | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Filing tool | accepts `documents`/`filedDocuments` strings, `lossDay`, `eventId`, `acres`; validates only id membership and the farm acre ceiling | `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` (2304–2388) | source-verified |
| Document vocabulary | closed 3-id list; no state lookup for any id | `src/farmbench/engine/disaster-aid.ts#DISASTER_AID_DOCUMENT_IDS` (47–52) | source-verified |
| Filing requirement | `REQUIRED_AID_DOCUMENTS = all three ids` (includes `feed_inventory` even for grazing) | `src/farmbench/engine/disaster-aid.ts#REQUIRED_AID_DOCUMENTS` (57–60) | source-verified |
| Kind document list | grazing requires `pasture_records` + `loss_evidence` at status/claim | `src/farmbench/engine/disaster-aid.ts#aidRequiredDocuments` (265–270); `src/farmbench/tools/registry/disaster-aid.ts#KIND_DOCUMENTS` (28–31) | source-verified |
| Persisted filing | stores event, year, loss day, filed day, acres, and the caller's document ids | `src/farmbench/engine/disaster-aid.ts#recordAidFiling` (116–154) | source-verified |
| Claim document check | compares filed ids against `requiredDocuments` and the closed vocabulary; no pasture record is read | `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (445–460, 470–480) | source-verified |
| Pasture state | `setPastureAcres` bounds `field.pastureAcres` to `field.acres`; nothing in the aid path reads it | `src/farmbench/engine/forage.ts#setPastureAcres` (172–188) | source-verified |
| Acre ceiling | whole-farm ceiling sums `field.acres + field.pastureAcres` | `src/farmbench/engine/disaster-aid.ts#farmAcreageForAid` (158–166) | source-verified |
| Payment amount | `round(acres × 6000)` where `acres` is the caller's filed acreage | `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (542–544) | source-verified |
| Ledger effect | none at filing; at claim the derived amount posts `receivables`/`gov_payments` | `src/farmbench/tools/registry/disaster-aid.ts` (260–276) | source-verified |

## Evidence matrix

| Check | Result | Evidence class |
|---|---|---|
| Pasture evidence is state-backed | **Fail** — `pasture_records` is a caller-supplied string; no persisted paddock/rotation/forage record is consulted (GD-01) | source-verified |
| A hand-built document id cannot self-attest | **Fail** — any caller can pass `['feed_inventory','pasture_records','loss_evidence']` and the filing is accepted (GD-01) | source-verified |
| Claim acreage is bounded by pasture state | **Fail** — grazing acres come from the caller's filing, bounded only by the whole-farm ceiling, not `field.pastureAcres` (GD-02) | source-verified |
| Farm acre ceiling is real | **Fail** — `field.acres + field.pastureAcres` double-counts a pasture field (GD-03) | source-verified |
| Filing document set matches published requirement | **Fail** — status/claim require 2 docs for grazing but filing requires all 3, including `feed_inventory` (GD-04) | source-verified |

## Outcome

**Not functional.** The evidence gate is a label check, not a state check. A farm with
no persisted pasture can file `pasture_records` as a string and claim `acres × 6000`
from the grazing pool, up to a ceiling that double-counts pasture acreage.

