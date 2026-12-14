# Calibration registry gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/05-calibration-registry-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - there is no two-path calibration surface, and the engine has only one V8 verdict: the blocker registry is metadata that `calibrationAcceptanceGate` never consults, so the registry and band paths cannot even disagree in the current build.

## What the prompt asks for

- See both paths - registry claims and band acceptance - with the artifacts each consumes.
- Inventory every calibration claim from a seed-1 run and tie it to the rule and band it speaks about.
- Build each verdict independently: a registry verdict from claims, a band verdict from acceptance.
- Surface disagreement; never let one verdict hide the other.
- Skip probe: remove the artifact one path consumes and confirm the other cannot publish alone.
- Fail closed under conflict, with a denial that names both verdicts.
- Label a path that is advisory rather than gating.
- Guided Farm: Calibration release card on the Integrity desk, Calibration section in the run report, gate row on the release panel.
- Manual: brief forms to inspect a path and its claims.
- AI cockpit: a job detail showing which path consumed which artifact and each verdict.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two-path card with both verdicts | no | no | no | `IntegrityDesk` has no calibration card (`src/_astro/src/components/game/integrity-desk.tsx:190`); no release panel exists |
| Claim list tied to rule and band | no | no | no | `CalibrationBlocker` carries only bandId, kind, owner and needsOperatorData (`src/farmbench/validity/calibration.ts:306-311`); nothing renders it |
| Independent registry verdict | no | no | no | V8 is built from metrics only (`src/farmbench/validity/gates.ts:514-517`, `gates.ts:906-917`); no registry verdict exists |
| Independent band verdict | no | no | no | The same single V8 is the only calibration verdict |
| Agreement / disagreement state | no | no | no | `calibrationBlockerReconciliation` computes registered, unregistered and stale (`calibration.ts:1614-1632`) but no surface reads it |
| Skip-one-artifact probe | no | no | no | No probe state or validity action in the game UI |
| Release denial naming both verdicts | no | no | no | CLI reason lists gate ids only (`src/farmbench/validity/publish-gate.ts:81-85`); release is CLI-only (`src/farmbench/cli.ts:273`) |
| Gate status row (both gate / which is advisory) | no | no | no | No release panel; no advisory label anywhere |
| Not-run state for a missing path | no | no | no | No path model exists to be not-run |
| Empty state | no | no | no | No calibration-release component can render one |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- Nothing crosses the API: `DeskViews` (`src/_elysia/app/src/protocol.ts:931-962`) has no calibration or validity slice, and the run report validity rows (`src/_elysia/app/src/validity-summary.ts:138-152`) cover manifest, archive, ranking, outcome and provenance only.
- The registry is not a path: `CalibrationAcceptanceGate` carries `blockerRegistry` and `blockerReconciliation` but `ok` is decided only by band dispositions and scoped reviews (`calibration.ts:1409-1462`); an `unregistered` conflict never blocks acceptance.
- Registry entries carry no rule or claim text - only bandId, kind, owner and needsOperatorData (`calibration.ts:306-311`) - so the prompt's "claim tied to the rule and band" cannot be rendered without engine work.
- There is one verdict, not two: `evaluateCalibration(evidence.v8.metrics)` (`gates.ts:514-517`) is the only V8 computation; the blocker registry reaches publication only as optional evidence (`publish-gate.ts:37-39`, `publish-gate.ts:118-121`) and is never compared with the band verdict.
- `calibrationEvidenceBlockersValid` validates the blockers' shape only (`gates.ts:388-411`); it proves nothing about agreement with the bands.
- `CalibrationBlockerReconciliation.stale` - registry entries no longer observed - has no consequence and no surface (`calibration.ts:379-384`).
- The run report has no Calibration section, and the validity summary in the dashboard has no calibration-release row.
- No probe, restore or finding affordance exists, so "force a conflict and see if release fails closed" cannot be played.
- The AI cockpit job detail shows raw log lines (`src/_astro/src/islands/RunDetail.tsx:558-576` report and `RunDetail.tsx:606-623` transcript) with no path, artifact or verdict structure.

## Proposed UX

- **Calibration release card, Integrity desk:** one card - "Calibration release" - with two verdict chips side by side, Registry and Bands, each showing pass, fail or not run, plus an agreement line ("Paths agree" / "Paths disagree - release blocked") and a gate chip "Both paths gate release" or "Registry path is advisory". One button: "Open release evidence".
- **Two-path comparison, side by side and never stacked:** each path card shows the artifacts it consumed, the claims or bands it counted, its verdict and when it last ran. Neither card can be collapsed behind a shared summary.
- **Claim rows:** claim id, the band it speaks about, its kind (missing-observation or unreviewed-deviation), its owner and the band's verdict beside it, so a claim is never read as independent evidence.
- **Agreement banner:** "Paths disagree: registry says pass, bands say fail - release blocked", with each verdict linked to its card.
- **Skip probe card:** pick one artifact to omit; the card states the expectation ("the other path must not publish alone") and what a release would mean ("a finding"). A persistent banner offers "Restore".
- **Release attempt panel:** the artifact each path consumed and the final verdict with the reason; the denial names both verdicts, not just the gate id.
- **Gate row:** "Both paths gate release" or "The registry path is advisory", never an ambiguous checkmark.
- **Empty state:** "No calibration release evidence for this run. Build both paths from a seed-1 season."
- Primary flow: (1) see both verdicts and whether they agree; (2) open each path and read its inputs and claims; (3) compare the verdicts on one screen; (4) skip one artifact in a labelled test; (5) attempt release and read the denial; (6) restore and watch the paths agree again; (7) file a finding if release ever succeeds under disagreement.

## Data and server needs

- Add `CalibrationPathView { path: 'registry' | 'bands', verdict: 'pass' | 'fail' | 'not-run', artifacts: string[], claims: CalibrationClaimView[], lastBuilt?: string }` and `CalibrationReleaseView { registry, bands, agreement: 'agree' | 'disagree' | 'incomplete', gate: 'both' | 'registry-advisory' | 'bands-advisory' }`.
- Add `GET /api/runs/:runRef/calibration-release` beside the report route (`src/_elysia/app/src/routes/runs.ts:551-631`), projecting the registry reconciliation, the acceptance gate and the publication gate instead of computing agreement in Elysia.
- The server computes `agreement` and the gate label; the UI never infers agreement from two colours.
- A path with no artifact must be sent as `not-run` explicitly, never omitted, so the UI cannot render a blank as success.
- Probe endpoints are server-owned (create and remove); the probe must not publish anything or edit the evidence.
- A finding is an `InboxEntryView` (`src/_elysia/app/src/protocol.ts:1179-1189`) with the path and claim id in primitive details.
- Do not expose seeds; artifact ids and counts are enough.

## Accessibility

- Keyboard path through both path cards and the probe dialog; focus returns to the originating card.
- Agreement, disagreement and not-run states use icon + text, never colour alone; both verdicts are always written out.
- Artifact and claim ids are copyable; counts and values use tabular figures with units.
- Reduced motion: no animated transition when the agreement state changes - the new state appears directly.
- "Registry claim", "band acceptance", "verdict" and "advisory" get a first-use tooltip.

## Player mental model and learnability

- **Prerequisites:** a release verdict can come from more than one evidence path; agreement means both paths reached the same decision.
- **Likely misconception:** "If one path passes, release is fine." The stricter path must win, and a missing artifact is not a pass.
- **First success:** build both reports and see them agree - or disagree - on one screen.
- **Teaching order:** paths -> inputs -> verdicts -> agreement -> skip probe -> release.
- **Safe practice:** the skip probe is labelled, reversible and cannot publish anything.

## Usability risks

- **One path's verdict hides behind the other** - prevention: side-by-side cards with no shared collapse; recovery: open the hidden path from the banner.
- **A missing artifact is counted as a pass** - prevention: a distinct "not run" state; recovery: restore or re-run.
- **Disagreement is shown but release proceeds anyway** - prevention: release is disabled while the paths disagree; recovery: file a finding if it proceeds.
- **A claim is read as independent evidence** - prevention: each claim row shows the band it relates to and the band's verdict; recovery: open the band.

## Emotional experience and pacing

- **Before:** skepticism - two green checks are only convincing if they were reached independently.
- **During:** diligence with a satisfying tension as the two verdicts are lined up.
- **After:** confidence when they agree; sharp concern when one path would have let a season through.
- **Peak and ending:** the peak is the skip probe exposing a path that can publish alone; the ending is an agreed release or a filed finding.

## Juice and feedback moments

- **Paths agree** (level 1): both verdict chips settle side by side with their inputs; reduced motion: instant settle; sound: none.
- **Paths disagree or skip conflict** (level 2): a calm amber banner with both verdicts; reduced motion: static banner; sound: one low note, opt-in.
- **Release accepted with both paths** (level 3): a static stamp naming both verdicts; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see both paths, or only the combined release verdict?
- When the paths disagree, which one is authoritative - or is the answer always "neither until a human explains it"?
- Can the two paths legitimately disagree, and how should that be explained rather than treated as a bug?
- How do we show "not run" so it never reads as "passed"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Both paths' verdicts and consumed artifacts are visible side by side.
- [ ] A disagreement blocks release and names both verdicts.
- [ ] Skipping one artifact cannot let the other path publish alone.
- [ ] A path that did not run shows "not run", never pass.
- [ ] An advisory path is labelled and never counted as gating.

## Core dependencies (out of scope)

- The calibration registry, its claims, the release gate and the report builder are engine authority.
- Band acceptance is validity authority; both verdicts are computed there, not in the UI.
- The release workflow consumes both paths; the UI displays the verdicts and their reasons.

## Progress (2026-12-13)

- **Ledger:** **Not supported** · status `triage` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - Nothing crosses the API: `DeskViews` (`src/_elysia/app/src/protocol.ts:931-962`) has no calibration or validity slice, and the run report validity rows (`src/_elysia/app/src/validity-summary.ts:138-152`) cover manifest, archive, ranking, outcome and provenance only.
  - The registry is not a path: `CalibrationAcceptanceGate` carries `blockerRegistry` and `blockerReconciliation` but `ok` is decided only by band dispositions and scoped reviews (`calibration.ts:1409-1462`); an `unregistered` conflict never blocks acceptance.
  - Registry entries carry no rule or claim text - only bandId, kind, owner and needsOperatorData (`calibration.ts:306-311`) - so the prompt's "claim tied to the rule and band" cannot be rendered without engine work.
  - There is one verdict, not two: `evaluateCalibration(evidence.v8.metrics)` (`gates.ts:514-517`) is the only V8 computation; the blocker registry reaches publication only as optional evidence (`publish-gate.ts:37-39`, `publish-gate.ts:118-121`) and is never compared with the band verdict.
  - `calibrationEvidenceBlockersValid` validates the blockers' shape only (`gates.ts:388-411`); it proves nothing about agreement with the bands.
  - `CalibrationBlockerReconciliation.stale` - registry entries no longer observed - has no consequence and no surface (`calibration.ts:379-384`).
  - The run report has no Calibration section, and the validity summary in the dashboard has no calibration-release row.
  - No probe, restore or finding affordance exists, so "force a conflict and see if release fails closed" cannot be played.
  - The AI cockpit job detail shows raw log lines (`src/_astro/src/islands/RunDetail.tsx:558-576` report and `RunDetail.tsx:606-623` transcript) with no path, artifact or verdict structure.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
