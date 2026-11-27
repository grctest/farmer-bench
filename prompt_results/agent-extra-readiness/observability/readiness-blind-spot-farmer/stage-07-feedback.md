# Stage 7 — Feedback

**Claim under test:** after the chore, does readiness update so the agent can confirm resolution?

**Source-verified.** `buildObservation` is stateless and rebuilt per round: `src/farmbench/engine/observe.ts#buildObservation` (line 2280) calls `buildObservationContext`, which recomputes `crewReadiness` (line 2440) and `herdCare` (line 2617) from the *current* state each time. `src/farmbench/engine/care.ts#careStatus` recomputes `daysSince*` and `reasons` from `herd.care` and the clock; once a care task appends a record (`care.ts#careTaskRecord`, line 422), the corresponding `lastFedDays`/`lastWaterDays` reset and the reason disappears. Feedback is therefore live at the level of *reason strings*.

However, since no due day or tool name was ever shown, "confirmation" is only the disappearance of a coarse reason; the agent cannot compare a published due day against a resolved day. `lat.md/tools.md#Observations` describes rebuild-per-round in the provider loop, consistent with this.

**Runtime-probed.** No mutation round was executed; no before/after observation diff was measured. This stage is **source-verified only**.

**Verdict:** PARTIAL — reasons do update, but the loop lacks the due-day/tool fields needed for explicit confirmation. Finding F1 (low-severity aspect).
