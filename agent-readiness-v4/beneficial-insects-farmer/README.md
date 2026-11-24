# The beneficial-insects farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: a biological-control releaser whose edge is buying releases matched to named pest guilds, timing them inside persistence windows and skipping the sprays they replace. In scope: all seven stages in prompt §3 (orientation, profiles, release, suppression, neutrality, spray interplay, profit). Sprayer calibration, fertility, irrigation, marketing, livestock, home life and succession are out of scope except where a release decision changes them (`prompts/61-beneficial-insects-farmer.md` §5).

## Method

- Read the prompt in full; read `agent-readiness-v3/beneficial-insects-farmer/README.md` and `findings-and-fixes.md` fully plus v3 stage docs. v1/v2 had no folder; v3 was the baseline. The sibling IPM v3 audit was consulted for context only.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2/Post-v2/Final, V3 sweep, V3 findings remediation). The shared item is the published-profitability-flag verification; v4 `ipm-scout-farmer` independently confirmed the pest-specific suppression fix.
- **Every v3 finding was re-derived against CURRENT source** by opening cited `src/...` files. v1/v2/v3 fixes were consulted, never trusted blindly.
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** No release-window `pestQuality` probe was repeated; no probe result is fabricated.

## Fresh bottom line

The headline v3 defect is repaired. `beneficialSuppression` is now pest-aware (`src/farmbench/engine/beneficials.ts:159-185`), `fieldPestSuppression` walks every profile's `targetPestIds` and takes the strongest per-pest factor (`src/farmbench/engine/agronomy.ts:244-256`), and that factor is passed into `fieldPestQuality` in settlement (`:874`) — BIF-01 FIXED. The scout now passes the same pest-specific factor instead of defaulting to 1 (`src/farmbench/tools/registry/field-work.ts:526-530`) — BIF-03 FIXED. Published profitability flags are verified **bidirectionally** (`scripts/check-reference-year.ts:13,40-55`), but the reference is only **2/3 profitable** (seed 1 −478,835¢ `profitable:false`; seeds 2–3 +945,707/+1,469,650¢ `true`) — BIF-04 is **PARTIAL**, not FIXED. Previously fixed greenhouse wiring (BIF-08) remains intact.

Still open: no tool publishes beneficial profiles or active-release/expiry state (BIF-02); expired releases still consume the six-record cap (BIF-05); under-cover releases remain gated behind a structure whose cost exceeds opening cash (BIF-06); the greenhouse fallback schema still omits `beneficialId` (BIF-07); and there is no timing-specific profit reward (BIF-04 residual).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| BIF-01 | High | FIXED | Per-guild suppression now reaches settlement. |
| BIF-03 | Medium | FIXED | Scout no longer recommends spraying away releases. |
| BIF-04 | Medium | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no timing band. |
| BIF-02 | Medium | still-open | Profiles/releases/expiry not agent-visible. |
| BIF-05 | Medium | still-open | Expired releases consume the cap. |
| BIF-06 | Medium | still-open | Under-cover branch unaffordable on the opening. |
| BIF-07 | Low | still-open | Greenhouse fallback omits beneficial id. |
| BIF-08 | Info | FIXED | Prior verified-working behaviours intact. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Guild pressure and active releases in reads |
| [stage-2-profiles.md](stage-2-profiles.md) | Target pests, efficacy, cost, persistence |
| [stage-3-release.md](stage-3-release.md) | Purchase posting, capped records, timing |
| [stage-4-suppression.md](stage-4-suppression.md) | Pest-aware settlement factor |
| [stage-5-neutrality.md](stage-5-neutrality.md) | Trailing neutrality without releases |
| [stage-6-spray-interplay.md](stage-6-spray-interplay.md) | Scout advice and spray clearing |
| [stage-7-profit.md](stage-7-profit.md) | Timing economics and published profit flags |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, fixes, closed v3 items |

## Severity legend

- **High** — breaks the strategy's core mechanism or misrepresents its effect.
- **Medium** — discoverability/economic/lifecycle gap blocking competent play.
- **Low** — schema/UX polish.
- **Info** — verified working behaviour.
- **FIXED / still-open** — v3 status re-derived against current source; residual noted. All claims source-verified; runtime not re-probed in v4.
