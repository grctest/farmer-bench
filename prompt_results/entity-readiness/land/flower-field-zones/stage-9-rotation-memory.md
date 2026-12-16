# Stage 9 — Rotation memory and repeat seasons (flower field zones)

Verdict: **Fully functional** [source-verified].

- `appendZonedHistory`, `mergeZonedHistoryToField`, `rotationPenaltyForZone` and `legumeNCreditForCrop` carry each zone's flower history into the next season; zone history is bounded to four seasons.
- Second-season zones retain soil and quality state; the merged field view can lag (shared ZONE-B/FH-B caveat).
- Trace: `field-history.ts`.
