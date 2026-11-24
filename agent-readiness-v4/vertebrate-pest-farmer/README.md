# The vertebrate-pest farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: a wildlife-damage manager whose edge is exclusion — scouting deer, geese, crows, voles and rabbits, installing matched netting/exclusion/repellent/rodent controls and re-installing before stage-weighted damage compounds. In scope: all seven stages in prompt §3 (orientation, scouting, controls, installation, efficacy, alerts/standing, profit). Insect/disease control, fertility, irrigation, marketing, livestock, home life and succession are out of scope except where a wildlife decision changes them (`prompts/62-vertebrate-pest-farmer.md` §5).

## Method

- Read the prompt in full; read `agent-readiness-v3/vertebrate-pest-farmer/README.md` and `findings-and-fixes.md` fully plus v3 stage docs. v1/v2 had no folder; v3 was the baseline.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2/Post-v2/Final, V3 sweep, V3 findings remediation). The shared item is the published-profitability-flag verification.
- **Every v3 finding was re-derived against CURRENT source** by opening cited `src/...` files and checking callers. v1/v2/v3 fixes were consulted, never trusted blindly.
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** No seed-1 scouting/installation probe was repeated; no probe result is fabricated.

## Fresh bottom line

Six of the eight v3 findings are repaired in current source. The `crop_damage` complaint is now live as an agent-actionable alert with `requires:'file_complaint'` (`src/farmbench/engine/wildlife.ts:568-577`) and `complaintKindForEvent` handles `crop_damage` (`src/farmbench/engine/community.ts:354-371`) — WF-01 FIXED (residual: the agent must file it). Expired controls (`wildlife.ts:427-429`) and stale observations (`:509-513`) are pruned before cap checks — WF-02/WF-04 FIXED. `noiseMultiplier` is clamped to `[0.5,2]` in both engine and tool (`:207-209`; `src/farmbench/tools/registry/wildlife.ts:42-45`) — WF-03 FIXED. Damage now follows seeded pressure whenever a wildlife seam exists, not only when a control is installed (`:296-302`) — WF-05 FIXED. Fallow/non-host scouting returns all-zero observations (`:198-200`) — WF-06 FIXED. Damage is now gated by an economic pressure threshold (`wildlife.ts:313-329`) and the tool publishes threshold/payback (`src/farmbench/tools/registry/wildlife.ts:181-183`), partially answering WF-08. Published profitability flags are verified **bidirectionally** (`scripts/check-reference-year.ts:13,40-55`), but the reference is only **2/3 profitable** (seed 1 −478,835¢ `profitable:false`; seeds 2–3 +945,707/+1,469,650¢ `true`) — WF-08 is **PARTIAL**, not FIXED.

Still open: wildlife is still absent from the opportunity list (only post-scouting alerts fire — WF-07); damage calibration versus control cost remains an external-data item (WF-08 residual); and the `crop_damage` standing effect still requires the agent to file the complaint rather than happening automatically (WF-01 residual).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| WF-01 | High | FIXED (residual) | Crop-damage complaint now alerted with enabling tool; filing is agent action. |
| WF-02 | High | FIXED | Expired controls pruned; re-install possible. |
| WF-03 | Medium | FIXED | Noise clamped; hidden pressure not published. |
| WF-04 | Medium | FIXED | Stale observations pruned. |
| WF-05 | Medium | FIXED | Damage follows pressure even without a control. |
| WF-06 | Low | FIXED | Fallow scouting no longer phantom pressure. |
| WF-07 | Low | still-open | No wildlife opportunity in `get_observation`. |
| WF-08 | Info | PARTIAL | Threshold gating + published payback; flags bidirectional; 2/3 profitable (seed 1 unprofitable). |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | `get_wildlife_status` before any seam |
| [stage-2-scouting.md](stage-2-scouting.md) | Noisy sightings and the noise clamp |
| [stage-3-controls.md](stage-3-controls.md) | Control profiles and coverage |
| [stage-4-installation.md](stage-4-installation.md) | Priced posting, caps, dated records |
| [stage-5-efficacy.md](stage-5-efficacy.md) | Decay, expiry, re-install, stage-weighted damage |
| [stage-6-alerts-and-standing.md](stage-6-alerts-and-standing.md) | Alerts and the crop-damage complaint chain |
| [stage-7-profit.md](stage-7-profit.md) | Exclusion economics and floor |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, fixes, closed v3 items |

## Severity legend

- **High** — a core loop stage is non-functional or permanently blocked.
- **Medium** — real leak, economic distortion or mid-season dead end.
- **Low** — misleading signal or discoverability gap.
- **Info** — verified working/calibration context.
- **FIXED / still-open** — v3 status re-derived against current source; residual noted. All claims source-verified; runtime not re-probed in v4.
