# Stage 3 — Weigh sessions (v4)

**Fixed (HW-10, carried).** An unweighed herd defaults to `DEFAULT_CULL_WEIGHT_KG` with bounded 0.97–1.03 seeded noise, so a weigh cannot invent a 500 kg sheep (`engine/herd-work.ts:190-197`).

**Still open.** Weigh does not seed `conditionScoreHistory` (HW-14, `engine/herd-work.ts:188-200`), so BCS trend requires the separate `track_condition` tool (`tools/registry/animal-care.ts:586-588`), and no timing gate applies. **Fix:** call `nextBcsHistory` from the weigh session. Source-verified, runtime not re-probed.
