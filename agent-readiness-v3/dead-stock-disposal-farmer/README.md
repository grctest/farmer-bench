# Dead-stock and disposal farmer — v3 scenario-readiness audit

## Scope

This audit tests one narrow strategy under seed 1: a mortality manager whose entire edge is prompt, legal dead-stock disposal that beats compounding charges and pathogen risk while respecting severity-scaled deadlines, across a full 365-day season through the public tool surface. It asks whether the disposal tech tree is exposed, reachable, and functional (real state mutation plus ledger settlement), not whether the whole farm works. Mortality prevention, disease treatment, predator control, marketing, farmer home life, and succession are out of scope except where a disposal decision directly changes them.

The prompt's instruction to write to `agent-readiness/dead-stock-disposal-farmer/` was overridden by the operator brief to write this v3 folder. There is no v1 or v2 folder for this scenario, so every finding below is freshly derived; referenced v1/v2 remediation items are marked `FIXED` only where current code and probes confirm them.

## Method

1. Read all non-test `lat.md/*.md` docs plus the root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/livestock-systems.md`, `lat.md/environmental-systems.md`, `lat.md/livestock.md`, `lat.md/finance.md`, `lat.md/tool-domains.md`, and `lat.md/tool-catalog.md`.
2. Adopted the persona and probed seed `1` through `createRun` → `createSession` → `invokeTool` (401 tools, default `standard` ruleset; also opt-in `realism_v1` to verify the gated path). Probes covered `get_observation`, `get_herd_status`, `manage_predation`, `husbandry_task task=dispose`, `record_spill`/`contain_spill`/`get_waste_status`/`get_spill_status`, and multi-day `end_phase`/`end_day` loops with ledger balance reads.
3. Traced every section-3 stage and verified every section-4 symbol against current source; line numbers and symbols below are from the current working tree, not older audits.
4. The workspace mount intermittently returned `EIO`; probes were executed against a verified byte-for-byte copy of the current `src/` and `node_modules/` under `/var/tmp/opencode-deadstock/`. No source, `lat.md/`, or other folder was modified.

## FRESH bottom line

What works now: the disposal surface is exposed and reachable. `manage_predation register/dispose/status`, `husbandry_task task=dispose`, `get_observation`, `get_herd_status`, `get_livestock_movements`, `get_waste_status`, `record_spill`, and `contain_spill` all execute through the dispatcher. `husbandry_task task=dispose` posts real double-entry ledger entries (renderer 5,000c + 2,500c care spec; compost 1,500c + 2,500c spec behind a fresh-bedding gate) and charges a flat 15,000c late fine when the agent calls it after the deadline. Predation kills append `death` movements to the herd ledger. Spill penalties post nightly once per uncontained spill (verified: 2,500c for quantity 5). In opt-in `realism_v1`, compounding is fully live: by day 26 an undisposed herd produced 15 `DISPOSAL_COMPOUND` notices, ~314,888c in fines, and an `enteric` outbreak seeded from `DISPOSAL_COMPOUND_PATHOGEN`.

What breaks now: the persona's default route is broken in four independent ways. (1) `advanceDisposalCompounding` is `realism_v1`-only, so the public seed-1 `standard` run sees zero compounding charges and zero pathogen risk — probe: 8 undisposed deaths over 25 days, zero compounding notices and zero compounding fines. (2) In `standard`, ordinary mortality on a herd with no care ledger writes no `death` movement at all, so first carcasses are invisible to every disposal clock. (3) `buildObservation`/`get_herd_status` publish no per-carcass clock, disposal deadline, or inspection outcome, so the agent cannot see what it is supposed to beat. (4) Waste inspection and notice-to-comply fine helpers are unreachable dead code, and the two disposal-method taxonomies are disconnected: `manage_predation action=dispose` costs nothing and settles nothing. Delay is otherwise unpunished in `standard`, the "severity-scaled" deadline is hard-coded at 48 h while docs/note claim 24–72 h / 72 h, and compost paradoxically raises predation risk. The published seed-1 scripted year still loses $56,345.94, so no disposal discipline can make the default year profitable.

Post-v2 fixes confirmed (not new defects): typed-schema fallbacks accept `action`, `herdId`, and `method` on both disposal tools; disposal notices are uniquely id'd and do not duplicate across nights; and predation deaths do reach the shared movement ledger that disposal clocks read.

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| DS-01 | Critical | NEW | Compounding + filth-route outbreak are `realism_v1`-only; default seed-1 `standard` run is a no-op for the persona's core edge |
| DS-02 | High | NEW | `standard` mortality on a care-less herd writes no `death` movement, so first undisposed stock is invisible to disposal clocks |
| DS-03 | High | NEW | No disposal clock, deadline, or inspection outcome in `get_observation` or `get_herd_status`; no enabling tool surfaces carcass age |
| DS-04 | High | NEW | Waste inspection helpers (`wasteInspectionOutcome`, `sampleWasteDutiesForInspection`, `wasteStandingHit`, regulations, liability) have no live caller or tool |
| DS-05 | Medium | NEW | Notice-to-comply fine helpers are dead code; no regulator notice entity accrues `noticeFineCents` |
| DS-06 | Medium | NEW | Two disconnected method taxonomies; `manage_predation` disposal choice is free, unsettled, and does not clear the clock |
| DS-07 | Medium | NEW | "Severity-scaled" deadline is hard-coded 0.5 (48 h) at all live call sites; note text claims 72 h |
| DS-08 | Medium | NEW | Delay is unpunished unless the agent calls `husbandry_task dispose`; the late fine is flat, not day- or severity-scaled |
| DS-09 | Medium | NEW | Compost is gated on a fresh bedding pile and raises predation risk 1.1x; advertised cheap method is a perverse trade |
| DS-10 | Medium | NEW | Spill response deadline and pollution-rider liability are not consulted by tools; `reportingThresholdStatus` is hardcoded `unconfigured` |
| DS-11 | Low | NEW | `husbandry_task dispose` reports `costCents: 2500` while posting 7,500c; agent-facing economics are misleading |
| DS-12 | High | still-open | No profitability floor: reference seed-1 scripted year loses $56,345.94; needs external economic calibration |
| F-01 | — | FIXED | Fallback schemas expose disposal/method arguments through the dispatcher |
| F-02 | — | FIXED | Disposal notices are uniquely id'd and do not duplicate per night |
| F-03 | — | FIXED | Predation deaths append to the shared movement ledger read by disposal clocks |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Deadlines](stage-2-deadlines.md)
- [Stage 3 — Method choice](stage-3-method-choice.md)
- [Stage 4 — Compounding](stage-4-compounding.md)
- [Stage 5 — Pathogen risk](stage-5-pathogen-risk.md)
- [Stage 6 — Inspection](stage-6-inspection.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **Critical** — the persona's core edge cannot function on the default public run.
- **High** — a whole stage is unreachable, invisible, or has no live settlement path.
- **Medium** — a mechanic exists but is miscalibrated, mislabeled, dead-coded, or only partly wired.
- **Low** — agent-facing reporting/UX defect that does not block the loop.
- Status `NEW` = found in this v3 audit; `still-open` = carried from cross-persona remediation context and awaiting external data/product decision; `FIXED` = verified fixed in current code.
