# Stage 1 — Orientation

**Verdict: Works.** Standing, complaint history, bands, terms multiplier and sensitive neighbours are observable with enabling tools.

**Design intent.** `lat.md/community-welfare.md` expects standing and neighbour relations to be legible; `lat.md/tool-catalog.md` expects enabling schemas.

**Source-verified trace (S).**
- `engine/observe.ts:1812-1814,2528-2529` publishes `communityTermsMultiplier` via `communityStandingNavHint(state)` and a label; `community.ts#communityStandingNavHint:1223-1225` returns `communityTermsMultiplier(averageCommunityStanding(state))`.
- `engine/observe-views.ts:2872` merges `wildlifeAlerts(state)`; `community.ts#communityComplaintAlerts:1188-1213` emits complaint notices with `enablingTool:'respond_to_complaint'`.
- `tools/registry/community.ts:322` publishes per-neighbour `termsMultiplier`; `:137-139` reads kind and standing. Fallback schema keys `file_complaint`, `respond_to_complaint`, `trade_with_neighbour`, `get_reputation` exist in `tools/input-schema-fallbacks.json`.

**Runtime probe (R).** Not run for stateful observation; pure multipliers were probed (stage 4).

**What works / gaps.** Standing and history are visible. Gap: the observation surfaces an aggregate `communityTermsMultiplier` but not the per-neighbour standing history needed to know *which* neighbour is hostile before a sale.

**Fix.** Add `neighbours:[{id,standing,band,complaints}]` to the community observation view (Low: `engine/observe.ts:2528`, `engine/observe-views.ts`).
