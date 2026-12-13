# Stage 3 - Evidence (`grazing_disaster`)

Whether pasture and acreage records come from state and whether a hand-built
document id can self-attest the loss. Evidence setup: seed 42, ruleset
`standard`, opening scenario "standard diversified farm", horizon 365 days;
**no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Filing record | `AidFiling{eventId, yearIndex, lossDay, filedDay, acres, documents}` | `disaster-aid.ts#AidFiling` (`:61-69`), `#recordAidFiling` (`:89-114`) | source-verified |
| Filing tool | `file_disaster_aid_documents` | `registry/logistics.ts:2148-2246` | source-verified |
| Document ids accepted | any of `feed_inventory`, `pasture_records`, `loss_evidence` | `disaster-aid.ts:46-50`; `registry/logistics.ts:2176-2182` | source-verified |
| Document backing | none - ids are caller strings with no state artifact | `registry/logistics.ts:2183-2192` | source-verified |
| Claim document gate | filing documents must contain `pasture_records` + `loss_evidence` | `registry/disaster-aid.ts:156-160`; `disaster-aid.ts:404-419` | source-verified |
| Acreage authority | filing acres, clamped by field and farm | `registry/disaster-aid.ts:141-145`; `disaster-aid.ts:438-465` | source-verified |
| Pasture acres in farm total | `field.pastureAcres` counted | `disaster-aid.ts:117-124` | source-verified |
| Unverified documents | caller documents that differ from the filing are rejected | `disaster-aid.ts:422-437` | source-verified |

## Trace

The acreage side is state-bound: the filing's acres must be positive and not exceed the farm's summed field and pasture acres, and the claim clamps to the field. The event and loss day are also state-bound through the filing.

The document side is not. `pasture_records` and `loss_evidence` are semantic strings supplied by the caller to the filing tool; nothing checks that a pasture record or a loss record exists elsewhere in state. The claim then treats the filing's documents as verified, so an agent can self-attest the document set. This is weaker than the prompt's "a hand-built document id cannot self-attest the loss" (GD-04).

As with feed aid, the filing tool requires the full three-document set including the other kind's document (feed inventory for grazing), while the claim needs only two (GD-06).

## Gate classification

- **Executed: pass** - documents are checked against the filing.
- **Effective: partial** - documents are not state-backed.
