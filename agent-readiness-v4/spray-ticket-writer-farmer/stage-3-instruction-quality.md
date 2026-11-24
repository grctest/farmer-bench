# Stage 3 — Instruction quality (spray ticket, v4)

Instruction grading now reaches settlement, but the dedicated rework-hours helper is still dead.

**Works (F-02/F-05 PARTIAL).** `sprayTicketDriftMultiplier` (`src/farmbench/engine/spray-ticket-terms.ts:148-164`) calls `sprayTicketCompleteness` (`:65`) and `scoreSprayTicketInstruction` (`:125`) and is called by `applySprayWorkOrderCore` at `src/farmbench/engine/crop-operations.ts:753-756`. Its result scales `applySprayDriftComplaints` (`:780-788`) and feeds `priceSprayStopBreach` (`:765-774`), so a complete/read-back ticket halves complaint odds and a vague ticket raises them (`VAGUE_HOURS_MULTIPLIER`).

**Still broken.** `applySprayTicketDriftTerm` (`:167`), `sprayTicketReworkHours` (`:201`) and `sprayTicketsForAudit` (`:331`) still have no callers outside `spray-ticket-terms.ts`; vague tickets never post the rework cost (F-05 residual), and no ticket payload reaches the inspection packet (F-10).
