# Stage 7 — Profit (seasonal hiring, v4)

The whole-farm floor improved, but no staffed-crew reference proves timing pays.

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 profit **−478,835c**, seeds 2/3 **+945,707c**/**+1,469,650c**, floor enforced by `scripts/check-reference-year.ts`. The v3 "no profitable fixed-seed year" claim is obsolete for seeds 2–3 (SH-9 PARTIAL). v3's staffed probe (~$91k NAV loss, wages unpaid at day 365) was **not re-probed** in v4.

**Still open.** `schedulableCrewSlots` returns `max(1, effectiveCrew - 1)` under a positive reserve (`src/farmbench/engine/scheduler/capacity.ts:244-256`), so one hire adds crew hours but no work-order slot (SH-5), and there is no published staffed-crew 365-day reference to show hiring depth/ramps/retention changing NAV. **Fix.** Make the reserve consume hours rather than a whole slot and publish a staffed seed reference after calibration.
