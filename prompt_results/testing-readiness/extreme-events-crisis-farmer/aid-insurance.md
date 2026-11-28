# Aid and insurance

Checks disaster-aid notice/document/acre gates, receivable lag and the 72-hour crop-loss window.

## Documented intent
- `lat.md/information-programs.md#Disaster aid`, `lat.md/finance.md#Receivables`: 30-day notice, documents, acre cap, 45-day lag; 72-hour crop-loss notice.

## Current source
- `evaluateDisasterAid` (`engine/disaster-aid.ts:147`) implements the rule set; `claim_disaster_aid` (`tools/registry/disaster-aid.ts:86`) calls it with distinct codes (`DISASTER_PREREQUISITE_MISSING`, `UNKNOWN_FIELD`, `ALREADY_FILED`, `VALIDATION_ERROR`). `[source-verified]`.
- `apply_grant` (`tools/registry/programs.ts:252`) is a separate programme path with `VALIDATION_ERROR` for prerequisite failures; `log_loss_documents` anchors event/loss day/acres/documents. `[source-verified]` (`logistics.ts:2019`).
- `profit-opportunities.ts:269` names `claim_disaster_aid` as an opportunity. `[source-verified]`.

## Finding
- **EF-4 (still open, Medium):** two aid paths with different prerequisite surfaces; codes are now distinct (earlier "generic codes" claim is **partly fixed**) but not unified on `evaluateDisasterAid`'s rule set. `[source-verified]`.

## Verdict
Aid gates: **pass**. Path unification: **gap**.
