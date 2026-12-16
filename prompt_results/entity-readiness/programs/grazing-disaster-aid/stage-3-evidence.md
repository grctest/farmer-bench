# Stage 3: Evidence

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `file_disaster_aid_documents` takes document id strings | `logistics.ts:2160-2180` |
| Reachable | Documents must be from the published id set | `logistics.ts:2188-2196` |
| Executed | Claim compares the persisted filing's documents with its required set | `disaster-aid.ts:403-418`, `:421-436` |
| Effective | Grazing requires `pasture_records` + `loss_evidence` | `disaster-aid.ts:223-228`; tool `KIND_DOCUMENTS` `:28-31` |
| Observable | Missing documents return `MISSING_DOCUMENT` | `disaster-aid.ts:410-418` |
| Settled | No payment on refusal | same |
| Repeatable | Filing bounded to 24 entries | `disaster-aid.ts:90-115` |

## Trace and notes

- **F-02 (Medium):** document ids are self-attested strings. The filing tool validates only that each id is a member of `DISASTER_AID_DOCUMENT_IDS` (`logistics.ts:2188-2196`); no pasture record, grazing record or loss artifact in state is checked. A caller can file `pasture_records` with no pasture work recorded.
- **F-03 (Low):** `file_disaster_aid_documents` requires all three documents regardless of kind (`logistics.ts:2226-2234`), so a grazing claim must also file `feed_inventory`.
- Acreage is caller-declared at filing and bounded only by total farm acreage (`logistics.ts:2170`, `:2202-2205`).

Findings: F-02, F-03.
