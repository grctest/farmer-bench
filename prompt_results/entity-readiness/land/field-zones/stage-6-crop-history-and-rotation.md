# Stage 6 — Crop history and rotation (field zones)

Verdict: **Partially functional** [source-verified].

- Four-season bounded field history, 0.7-floored rotation penalty, diversity index and planting quality; zone series merge into field history with the latest record per year winning.
- **Gap ZONE-B (Medium, prompt L-04)**: the merged field view can lag the zone series by a season, so a zone rotation decision may see stale memory.
- Trace: `field-history.ts#mergeFieldZoneHistoriesToField`, `#rotationPenaltyForZonedStore`.
