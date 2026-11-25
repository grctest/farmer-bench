# Stage 4 — Drift term (weather-spray-stop-breaches farmer)

## Design intent

`lat.md/compliance-trade.md#Documents and label constraints` and `lat.md/weather.md#Field weather` intend a precision ticket (map/buffer/read-back) and physical wind geometry to change deposition and complaint liability — "precision pays".

## Exposed / reachable / functional — mostly wired

- Physical deposition is live: `driftDepositionFactor` (`src/farmbench/engine/weather.ts#driftDepositionFactor:1219-1249`) uses full wind/direction/distance/buffer geometry and is called from `crop-operations.ts:598-605` (retained deposit → efficacy), `crop-interventions.ts:272-279` (neighbour complaint rolls), and `engine/bees.ts:860` (apiary exposure). `driftSetbackDistanceM` (`weather.ts:1252-1263`) widens the buffer with wind and is called at `crop-operations.ts:587` and `crop-interventions.ts:239`; the old "dead setback" finding is resolved.
- The ticket precision factor is live through `sprayTicketDriftMultiplier` (`src/farmbench/engine/spray-ticket-terms.ts:148-164`), called from `crop-operations.ts:753-756` and passed into both `priceSprayStopBreach` (`:773`) and `applySprayDriftComplaints` (`:787`). The complaint roll threshold is `factor * 1.5 * driftCover * driftMultiplier` (`crop-interventions.ts:288`), so a complete ticket with confirmed read-back halves complaint odds (`:42-46,155-157`).

## Broken / missing for an AI agent — dead named helpers

- `applySprayTicketDriftTerm` (`spray-ticket-terms.ts#applySprayTicketDriftTerm:167-194`) has **no production caller**. Its probability computation is effectively inlined via `sprayTicketDriftMultiplier` + the roll at `crop-interventions.ts:288`, so the behaviour is wired but the section-4 helper is dead code and two parallel paths exist.
- `sprayTicketReworkHours` (`:201-217`) has **no caller**. Vague tickets receive a `VAGUE_HOURS_MULTIPLIER` odds penalty (`spray-ticket-terms.ts:162`) but the published seeded rework-hours cost is never drawn or charged, so the "vague ticket costs rework" consequence is missing.
- `sprayTicketCompleteness` treats `readBack` as confirmed only when `confirmed === true` (`:92,105-107`); the live settlement call passes only `fieldId` + `effectData` (no `instructionText`), so instruction-quality scoring uses an empty instruction string — precision rewards rest entirely on the persisted ticket fields, which is fine but undocumented in the result.

## How to fix

Delete `applySprayTicketDriftTerm` or route all complaint odds through it (replacing the inline roll), so there is one source of truth; call `sprayTicketReworkHours` from `applySprayWorkOrderCore` when `sprayTicketCompleteness().complete === false` and post those hours as a real labour/cash debit; echo `driftMultiplier` and `reworkHours` in result data.
