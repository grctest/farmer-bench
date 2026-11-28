# Stage 6 — Advice and letters

Letters are flagged pre-due; advice reads are flagged only after expiry. **Partial — finding F1.** [source-verified]

- Letters: `lettersAlerts` emits `Unrouted letter ...` for arrived unrouted letters with `daysToDue = compareInfoDates(letterExpiry, now)`, including positive days before expiry, and names `manage_mail` (`src/farmbench/engine/letters.ts:432-456`); `letterFresh` uses `infoNotExpired` (`:123-127`). Joined into observation (`observe-views.ts:2937`).
- Advice: reads carry `expiresAt = addInfoDays(current, ADVICE_FRESHNESS_DAYS=3)` (`info-advice.ts:68,343,498`), but `get_advice adviceReadId` only returns `STALE_ADVICE` when `staleRead(...)` finds an **already expired** read (`info-advice.ts:256-266`). No pre-expiry advice alert is published.
- Consultation replies have `consultationAlerts` via `observe-views.ts:2937-2938`, but the forum question is about advice/letters; advice is the gap.
- Design intent: `lat.md/information-programs.md#Information dating` promises shared staleness semantics. [committed-artifact]
