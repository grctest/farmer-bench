# Label-compliant applicator farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of scenario 84 (`prompts/84-label-compliant-applicator-farmer.md`): can an AI agent run a label-lawyer strategy — check rate, crop, stage, buffer, drift, pollinator, re-entry and resistance before every application — end-to-end over a 365-day season?

## Scope

- In scope: orientation, label table, gate checks, zone blocks, rejection taxonomy, consequences, profit (prompt §3); the named §4 symbols in `application-constraints.ts`, `work-order-label-checks.ts`, `registry-work-orders.ts`, `crop-interventions.ts`, `community.ts`, `observe.ts#buildObservation`.
- Out of scope: pest-threshold strategy, sprayer cleaning, ticket writing and marketing except where a label decision changes them.

## Method

1. Read `prompts/84-label-compliant-applicator-farmer.md` in full; read `agent-readiness-v3/label-compliant-applicator-farmer/` README + findings + all seven stage docs. v1/v2 have no scenario folder; overlapping v3 `sprayer-hygiene-farmer` F-04/F-05 were consulted only for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation); the "spray residue and label gates" claim was re-verified.
2. Re-opened every cited `src/...` file and confirmed each symbol/line against the current tree, including the reference baseline and the catalog label notes.
3. No runtime probe was run for this scenario; all findings are **source-verified, runtime not re-probed**. No probe result is fabricated.

## Fresh bottom line

The label gate is **now a real gate**. Confirmed **FIXED since v3**: F-01 (`checkStandardSprayBlocks` now refuses PHI/REI/PLANT_BACK/BUFFER passes in the default `standard` ruleset with `LABEL_VIOLATION`, not just in `realism_v1` zones), F-04 (the spurious `PLANT_BACK` fine on never-cropped ground is guarded by `plantBackKnown`). PARTIAL: F-05 (the four blocking reasons are still narrow and zone blocks remain `realism_v1`-only, though standard whole-field now applies the same mirror), F-06 (the same-mode resistance helper now has callers in health/agronomy paths, but the `standard` booking gate still uses `sprayApplications * 0.05` with no mode field), F-08 (two drift helpers now have callers), F-11 (the catalog note now names both the 1.5 recommended and 2.5 max rates), F-10 (floor enforced, 2/3 seeds profitable).

Genuinely **still-open**: F-02 (no tool publishes the label table; `get_document` is still a stub), F-03 (gate inputs absent from observation), F-07 (REI override helpers still unused by live activation), F-09 (zoned sprays still resolve whole-field acres). No REGRESSED defects. Verdict: an off-label pass can now be refused and the first-spray false fine is gone; the remaining gaps are agent visibility and price/resistance consistency.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | FIXED | `standard` label gate now blocks legal-mirror cuts with `LABEL_VIOLATION`. |
| F-02 | High | still-open | No tool publishes `CROP_PROTECTION_LABELS`; `get_document` still a stub. |
| F-03 | High | still-open | Buffer/REI/annual-rate/resistance inputs absent from observation. |
| F-04 | High | FIXED | Spurious first-spray `PLANT_BACK` violation/fine guarded. |
| F-05 | High | PARTIAL | Standard whole-field mirror added; still 4 reasons, zones realism-only. |
| F-06 | High | PARTIAL | Resistance helper wired elsewhere; standard booking still ignores mode of action. |
| F-07 | Medium | still-open | `REI_OVERRIDE_MODES`/`reiEntryOutcome` still unused by activation. |
| F-08 | Medium | PARTIAL | Two drift helpers now have callers; one ticket helper still dead. |
| F-09 | Medium | still-open | Zoned spray still resolves whole-field (40 ac) acres. |
| F-10 | High | PARTIAL | Floor enforced, 2/3 profitable; seed 1 still −478,835c. |
| F-11 | Medium | PARTIAL | Catalog note now names both rates; no single agent-facing authority. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Crop stage, buffers, wind, REI, resistance visibility |
| [stage-2-label-table.md](stage-2-label-table.md) | Product labels as data and agent-facing exposure |
| [stage-3-gate-checks.md](stage-3-gate-checks.md) | The checker, reason codes and what actually blocks |
| [stage-4-zone-blocks.md](stage-4-zone-blocks.md) | Realism per-zone and standard whole-field legal mirrors |
| [stage-5-rejection-taxonomy.md](stage-5-rejection-taxonomy.md) | Blocking vs priced reasons and handling paths |
| [stage-6-consequences.md](stage-6-consequences.md) | REI entry, drift complaints, standing, resistance, fines |
| [stage-7-profit.md](stage-7-profit.md) | Seed-1 economics of gated vs ungated passes |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — the persona's defining mechanic cannot engage through the dispatcher.
- **High** — a core label decision is unobservable or mis-signalled.
- **Medium** — degraded information, dead helper or recoverability gap.
- Status: **FIXED** verified closed; **PARTIAL** improvement with residual; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.
