# Stage 3 — Follow-ups (v4)

**Fixed since v3 (LC-2).** `advanceLabourComplianceNight` is now called only from `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:563`), so the once-per-year follow-up no longer fires on a non-night phase on owner-only farms. Its amount is fixed by `labourFollowUpPenaltyCents(requirement)` (`src/farmbench/engine/labour-compliance.ts:241-255`) rather than `state.clock.day - dueDay`, so timing and charge no longer drift with when the pass runs. `penalizedYears` enforces the once-per-year bound (`:234-242`).

**Still-open (LC-3).** A late filing still pays the immediate charge plus this follow-up (up to 2× cap), and neither the tool description nor status discloses the second charge. Source-verified, runtime not re-probed.

**Fix.** Disclose both charges or make the follow-up a capped top-up; see `findings-and-fixes.md#LC-3`.
