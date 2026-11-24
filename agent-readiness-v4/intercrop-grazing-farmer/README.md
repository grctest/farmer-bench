# The intercrop-grazing farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: a companion-crop integrator who plants clover/vetch/cereal rye under a cash crop, grazes the standing forage within rest/residual rules, then terminates for nitrogen credit and residue while feeding the herd. In scope: all seven stages in prompt §3 (orientation, planting, grazing, termination, herd accounts, cash-crop interplay, profit). Tillage policy, breeding, health programmes, marketing, home life and succession are out of scope except where a companion decision changes them (`prompts/60-intercrop-grazing-farmer.md` §5).

## Method

- Read the prompt in full; read `agent-readiness-v3/intercrop-grazing-farmer/README.md` and `findings-and-fixes.md` fully plus v3 stage docs. v1/v2 had no folder; v3 was the baseline. The related regenerative v2/v3 findings were consulted as context only.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2/Post-v2/Final, V3 sweep, V3 findings remediation). The only shared item is the published-profitability-flag verification.
- **Every v3 finding was re-derived against CURRENT source** by opening cited `src/...` files and verifying callers. v1/v2/v3 fixes were consulted, never trusted blindly.
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** No graze/terminate A/B was repeated; no probe result is fabricated.

## Fresh bottom line

The plant → graze → terminate seam is now materially richer than in v3. Grazed forage credits both `feedReserveValueCents` and `herd.manureKg` (`src/farmbench/engine/intercropping.ts:322-334`) — IG-1 and IG-8 fixed. Cover grazing now routes through the real paddock model (`checkRotation`, `grazePaddock`, `restPaddockGrowth`, parasite/residual/ceiling records — `intercropping.ts:13-19,215-319`) — IG-2 fixed. Stale `cover_ready` alerts and levers are gated by `coverTerminationReady` (`src/farmbench/engine/observe-alerts.ts:958`; `src/farmbench/engine/profit-opportunities.ts:400,405,562`) — IG-5 fixed. Grazing is now advertised as a ruminant-gated profit lever (`profit-opportunities.ts:402-408`) and species-gated in the engine (`intercropping.ts:263,287-288`) — IG-6/IG-12 fixed (partial). Published profitability flags are verified **bidirectionally** (`scripts/check-reference-year.ts:13,40-55`), but the reference is only **2/3 profitable** (seed 1 −478,835¢ `profitable:false`; seeds 2–3 +945,707/+1,469,650¢ `true`) — IG-10 is **PARTIAL**, not FIXED.

Still open: the residual gate still uses `RESIDUAL_MIN_CM * 100` as kg/ha (IG-3); field status/observation still omit full forage/rest/termination detail (IG-4 residual); the rye immobilization penalty has no live production caller (IG-7); `graze_cover_crop` is still absent from the provider core-tool cheat sheet (IG-6 residual); and zoned termination lacks per-profile N-credit parity (IG-9 residual).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| IG-1 | High | FIXED | Grazed forage now credits feed value. |
| IG-2 | High | FIXED | Grazing uses the paddock/parasite/rest model. |
| IG-8 | Medium | FIXED (partial) | `herd.manureKg` credited; handling cost still unposted. |
| IG-4 | High | FIXED (partial) | Companion read exists; field status/observation thin. |
| IG-5 | Medium | FIXED | Stale cover alerts/levers gated. |
| IG-6 | Medium | FIXED (partial) | Graze lever added; provider cheat sheet still omits it. |
| IG-12 | Low | FIXED (partial) | Ruminant/species-AU gating added. |
| IG-10 | High | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no companion band. |
| IG-3 | Medium | still-open | Residual constant uses cm as kg/ha. |
| IG-7 | Medium | still-open | Rye immobilization penalty unreachable. |
| IG-9 | Medium | FIXED (partial) | Per-species credit live; zoned parity missing. |
| IG-11 | Low | FIXED | v2 seam fixes intact. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Companion status, forage, competition reads |
| [stage-2-planting.md](stage-2-planting.md) | Profiles, seed costs, competition factor |
| [stage-3-grazing.md](stage-3-grazing.md) | Feed/manure conversion, paddock model, residual unit |
| [stage-4-termination.md](stage-4-termination.md) | Maturity gate, N credit, zoned parity, stale signals |
| [stage-5-herd-accounts.md](stage-5-herd-accounts.md) | Feed budget, cover days, manure return |
| [stage-6-cash-crop-interplay.md](stage-6-cash-crop-interplay.md) | Competition vs credit/forage |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed economics and published profit flags |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, fixes, closed v3 items |

## Severity legend

- **High** — blocks profitability, hides the core interaction or misprices the companion benefit.
- **Medium** — documented capability advisory/inert/inconsistent, or unit/model mismatch.
- **Low** — schema/UX polish or edge-case guard.
- **FIXED / still-open** — v3 status re-derived against current source; residual noted. All claims source-verified; runtime not re-probed in v4.
