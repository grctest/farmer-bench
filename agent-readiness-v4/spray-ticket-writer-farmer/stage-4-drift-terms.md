# Stage 4 — Drift terms (spray ticket, v4)

Ticket precision now prices drift exposure, but the ticket's buffer does not change drift geometry.

**Works (PARTIAL F-04).** The ticket multiplier from `sprayTicketDriftMultiplier` (`spray-ticket-terms.ts:148-164`) is threaded into `applySprayDriftComplaints` (`crop-operations.ts:780-788`) and `priceSprayStopBreach` (`:765-774`). `driftSetbackDistanceM` (`weather.ts:1252`) is now live via `crop-operations.ts:587-590` and `crop-interventions.ts:238-239`, and `driftComplaintRisk` (`community.ts:278`) is a published helper.

**Still broken.** Both geometry sites still use the product-label buffer (`label?.bufferM ?? 0` at `crop-operations.ts:588`; `CROP_PROTECTION_LABELS[effectData.productId]?.bufferM ?? 0` at `crop-interventions.ts:239`). `effectData.bufferM` only enters via completeness scoring, so a 30 m ticket buffer on a 15 m-label product still does not widen the physical setback or change the deposition target (`crop-operations.ts:591-605`).
