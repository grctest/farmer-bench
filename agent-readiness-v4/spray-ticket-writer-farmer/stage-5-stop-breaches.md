# Stage 5 — Stop breaches (spray ticket, v4)

The stop rule is now evaluated against observed weather and priced on settlement — the stage is live.

**Works (FIXED F-03).** `applySprayWorkOrderCore` calls `weatherForSprayStop` (`src/farmbench/engine/crop-operations.ts:757-764`) and `priceSprayStopBreach` (`:765-774`, helper at `src/farmbench/engine/spray-ticket-terms.ts:266`). On a breach it emits a `SPRAY_STOP_BREACH` notice (`:789-806`), posts a rebook debit at `SPRAY_STOP_HOURLY_COST_CENTS = 1500` (`:85`, `:775-777`, `:807-824`), and skips the normal complaint path. `get_spray_stop_status` (`observability.ts:1227-1282`) gives the agent a pre-spray breach check; the seed-1 probe reported a wind breach.

**Residual.** No explicit rebook-hours charging from a confirmed read-back that stops a pass early; the ticket's `readBack.confirmed` currently affects complaint odds, not stop timing.
