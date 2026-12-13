# Stage 3 - Documents and notice (`feed_disaster`)

Whether the required document ids and the 30-day notice window are enforced
before a filing is accepted, and how rejections are reported.
Evidence setup: seed 42, ruleset `standard`, opening scenario "standard
diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Filing document gate | all of `REQUIRED_AID_DOCUMENTS` must be supplied to the filing | `registry/logistics.ts:2183-2192`; `disaster-aid.ts:56-58` | source-verified |
| Claim document gate | feed needs `feed_inventory` + `loss_evidence` | `registry/disaster-aid.ts:156-160`; `disaster-aid.ts:404-419` | source-verified |
| Notice window | 30 days, `filedDay - lossDay <= 30` | `disaster-aid.ts#DISASTER_AID_NOTICE_DAYS` (`:43`); `disaster-aid.ts:394-403`; `non-crop-insurance.ts#claimNoticeMet` (`:103-117`) | source-verified |
| Notice clock source | persisted filing loss day and filed day, never caller days | `disaster-aid.ts:373-378` | source-verified |
| Notice enforced at filing | **no** - the filing tool accepts a late filing | `registry/logistics.ts:2148-2246` | source-verified |
| Late rejection at claim | `LATE_NOTICE` -> `DEADLINE_PASSED` with `noticeDays` | `registry/disaster-aid.ts:222-235` | source-verified |
| Missing documents at claim | `MISSING_DOCUMENT` | `registry/disaster-aid.ts:225-226` | source-verified |
| Second filing for the same event/year | **replaces** the first (dedupe by event+year, then append) | `disaster-aid.ts:100-109` | source-verified |
| Status readout | active events with a complete filing, notice countdown, pool, claimed | `disaster-aid.ts#disasterAidStatus` (`:255-322`); `registry/quotes.ts:912-950` | source-verified |
| Events without a filing in the status | omitted from the list | `disaster-aid.ts:278-284` | source-verified |

## Trace

The notice window is a real gate, but it is enforced at claim time, not at
filing. `file_disaster_aid_documents` accepts a filing whose loss was reported
late; the later `claim_disaster_aid` then rejects it with `DEADLINE_PASSED`.

Because `recordAidFiling` replaces the prior filing for the same event and
year, an agent can re-file with a later `lossDay` (still covered by the active
event and not in the future) and shrink the loss-to-filed gap until it is within
30 days. The persisted "loss authority" is therefore mutable by the caller after
the fact, which defeats the notice window (FD-01, High).

The filing requires all three semantic documents (`feed_inventory`,
`pasture_records`, `loss_evidence`) even for feed aid, while the claim only
needs two of them; a feed-aid filer must supply an irrelevant pasture record
(FD-05, Low).

`get_disaster_aid_status` is documented as a pre-filing surface but lists only
events that already have a complete filing, so an agent cannot see an active
eligible event in order to start filing (FD-04, Medium).

## Gate classification

- **Executed: pass** - documents and notice are enforced on the claim.
- **Effective: partial** - the notice window can be laundered by re-filing.
- **Observable: partial** - rejection codes are specific, but unfiled events are hidden.
