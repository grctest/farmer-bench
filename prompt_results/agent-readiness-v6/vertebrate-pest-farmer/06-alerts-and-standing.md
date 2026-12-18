# Stage 6 — Alerts, stale observations and neighbour standing

**Question:** trace high-pressure alerts, stale observations, crop-damage complaints, Night complaint settlement and neighbour-standing effects.

**Stage verdict:** **Fully functional at the mechanic level**, with one disclosure gap already captured under W-62-2 (status recommendations use hidden pressure when stale). No runtime probe was run.

## Evidence matrix

| Claim | Evidence class | Source symbol |
|---|---|---|
| `wildlifeAlerts` emits high/medium alerts with `enablingTool` (`install_wildlife_control` or re-scout) | source-verified | `src/farmbench/engine/wildlife.ts#wildlifeAlerts` (829–880) |
| Alert threshold on fresh observed pressure ≥0.3; high at ≥0.55 | source-verified | `src/farmbench/engine/wildlife.ts:849–865` |
| Alerts use `freshWildlifeObservation`, so stale sightings emit nothing | source-verified | `src/farmbench/engine/wildlife.ts:847–849` |
| Alerts fan into observation with `basis: 'advisory-projection'`, `settlementInput: false` | source-verified | `src/farmbench/engine/observe-views.ts:5041–5045` |
| `crop_damage` is a published complaint kind | source-verified | `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` (123–130), event id map at 164 |
| `wildlifeCropDamageComplaint` fires at observed pressure ≥0.55 | source-verified | `src/farmbench/engine/wildlife.ts#wildlifeCropDamageComplaint` (625–638) |
| Night path builds bounded signals (cap 1/night) and calls `recordNeighbourComplaint` with once-keyed notice | source-verified | `src/farmbench/engine/community.ts#wildlifeCropDamageNightSignals` (1335–1360), `#applyWildlifeNightComplaints` (1530–1579), call at 1733; `MAX_WILDLIFE_CROP_DAMAGE_COMPLAINTS_PER_NIGHT` at 38 |
| Standing docks and complaint count increment; bands and multipliers | source-verified | `src/farmbench/engine/community.ts#recordNeighbourComplaint` (788), `#communityStandingBand` (133), `#communityStandingMultiplier` (144) |
| Standing enters NAV through `environmentalQualityBreakdown` | source-verified | `src/farmbench/engine/scoring.ts:629–653` |
| Alert enabling tools are registry-validated so no phantom hint is emitted | source-verified | `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`, install at `src/farmbench/tools/registry.ts:973–975` |

## Complete trace

**Public tool / action and exact schema.** Alerts are read through `get_observation` (observe domain, phase `'*'`) and `get_wildlife_status`. Recovery is via `install_wildlife_control` / `scout_wildlife`; standing can be inspected through the community tools (`communityToolEntries`). No wildlife-specific complaint-reply tool is required by the engine path — the Night complaint is automatic.

**Registration and availability predicate.** `wildlifeAlerts` is a pure engine reader called from `observe-views.ts` for every observation; no tool registration is needed for the alert itself. Its enabling tools are registered wildlife tools, validated at registry construction.

**Handler.** N/A for a direct engine reader. The Night complaint path is driven by `applyCommunityComplaintEvents` (community.ts:1638) → `applyWildlifeNightComplaints` (1530) → `wildlifeCropDamageNightSignals` (1335) → `wildlifeCropDamageComplaint`.

**Engine mutation.** `recordNeighbourComplaint` docks 12 standing points (subject to magnitude/kind), increments the complaint count, and the Night wrapper appends a `NOTICE-WILDLIFE-CROP-DAMAGE-<field>-<year>-<day>` notice with a once-check that also suppresses a repeat `CROP_DAMAGE_COMPLAINT` within 7 days (1543–1551). The function returns a replacement state consumed by the Night community pass.

**Scheduler / Night caller.** `applyCommunityComplaintEvents` is invoked from the Night community settlement (`src/farmbench/engine/community.ts:1733`); the scheduler/Night chain runs on the night close and invariants are checked there (`facade.ts#endPhase`, nightly validation).

**Persisted state and invariants.** Neighbour standing/complaints on `state.neighbours`; notices on `state.notices`; both validated by `invariants-community.ts` and the hub (`invariants.ts`). Notice id uniqueness is additionally checked by `invariants-notice-dedup.ts#assertNoticeStableIdReemission`.

**Observation / alert.** `get_observation` includes the wildlife alerts with an advisory basis and enabling tool. A stale sighting yields no alert because `freshWildlifeObservation` returns undefined (wildlife.ts:847), and the field observation reports null pressure with age/stale/confidence (`observe-alerts.ts:3958–3966`).

**Ledger / NAV settlement.** No direct ledger posting for a complaint. Standing is priced in `environmentalQualityBreakdown` (`STANDING_CENTS_PER_POINT`, `NEUTRAL_STANDING_POINTS`) so a complaint write-down lowers terminal NAV in both holding and forced bases. `scoreFarmRun` (`scoring.ts:1291`) consumes the same breakdown.

**Exact source symbol summary.** `src/farmbench/engine/wildlife.ts#wildlifeAlerts`, `#wildlifeCropDamageComplaint`, `#freshWildlifeObservation`; `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS`, `#recordNeighbourComplaint`, `#applyCommunityComplaintEvents`, `#applyWildlifeNightComplaints`; `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`.

## Gate assessment

- **Exposed / Reachable / Executed / Effective:** pass — alert → enabling tool → Night complaint → standing → NAV is a live chain with registered codes and enabling tools.
- **Observable and recoverable:** pass for stale observation handling (null pressure, age, confidence, no stale-number alert); the hidden-pressure recommendation fallback is a separate finding (W-62-2).
- **Settled and durable:** pass — notices are once-keyed and standing persists through invariants.
- **Repeatable and economical:** the 7-day suppression window bounds repeat complaints; no runtime probe.
