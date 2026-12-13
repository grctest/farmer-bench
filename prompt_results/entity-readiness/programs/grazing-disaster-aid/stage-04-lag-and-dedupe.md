# Stage 4 - Lag and dedupe (`grazing_disaster`)

Whether `recordAidFiling` enforces the notice window and the 45-day lag and
refuses a second claim for the same event. Evidence setup: seed 42, ruleset
`standard`, opening scenario "standard diversified farm", horizon 365 days;
**no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Dedupe key | `disaster_aid:grazing:<event>:<field|farm>:<year>` | `registry/disaster-aid.ts#disasterAidDedupeKey` (`:71-79`) | source-verified |
| Duplicate claim | `ALREADY_FILED` | `registry/disaster-aid.ts:250-263` | source-verified |
| Filing key | event + year only | `disaster-aid.ts:100-109` | source-verified |
| Second filing | replaces the first | `disaster-aid.ts:89-114` | source-verified |
| Notice window | 30 days from persisted loss to persisted filed day | `disaster-aid.ts:394-403`; `non-crop-insurance.ts:103-117` | source-verified |
| Notice at filing | not checked | `registry/logistics.ts:2148-2246` | source-verified |
| Lag constant | 45 days | `disaster-aid.ts:53` | source-verified |
| Due day | `min(365, reportedDay + 45)` | `disaster-aid.ts:525` | source-verified |
| Night settlement | `grantReceiptsNight`, due day exact match, once key | `transfers-night.ts:260-326` | source-verified |

## Trace

Claims are deduped per kind/event/field/year, so a second grazing claim in the same bucket is refused. A feed claim and a grazing claim for the same event are both allowed (different kinds), and their shared recovery key is what bounds combined recovery (stage 5).

Filings are not immutable: a second filing for the same event/year replaces the first, and since the notice is measured loss-to-filed from the persisted filing, an agent can move `lossDay` forward within the event window and make a late loss timely (GD-01, High). The notice is also not checked when the filing is accepted.

The lag is clipped at year end: a claim filed after day 320 settles on day 365, not 45 days later (GD-03, Medium).

## Gate classification

- **Executed: pass** - the scheduled receipt settles in the real Night chain.
- **Effective: partial** - notice laundering and lag clamp.
- **Settled and durable: pass** - receivable to cash once.
