# Calibration registry gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/05-calibration-registry-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the engine keeps two calibration ledgers (band metrics and the acceptance-blocker registry) and reconciles them (`src/farmbench/validity/calibration.ts:1413-1485`, `:1634-1659`), but the dashboard shows one V8 row, and the registry path does not currently affect the V8 verdict: `evaluateCalibration` consumes only metrics (`src/farmbench/validity/gates.ts:971-1000`), while blockers are merely carried by the publish gate (`src/farmbench/validity/publish-gate.ts:95`, `:118-121`).

## What the prompt asks for

- See both paths - registry claims and band acceptance - with the artifacts each consumes.
- Inventory every calibration claim from a seed-1 run, tied to the rule and band it speaks about.
- Build each verdict independently: a registry verdict from claims, a band verdict from acceptance.
- Surface disagreement; never let one verdict hide the other.
- Probe by skipping one artifact and confirm the other path cannot publish alone.
- Fail closed: a release under conflict is denied, and the denial names both verdicts.
- Label a path that is advisory rather than gating.
- Guided Farm: a Calibration release card on the Integrity desk, a Calibration section in the run report, a calibration gate row on the release panel.
- Manual: brief forms to inspect a path and its claims; AI cockpit: a job detail showing which path consumed which artifact and each verdict.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two-path comparison (registry vs bands) | no | no | no | The Integrity desk has no calibration release card (`src/_astro/src/components/game/integrity-desk.tsx:1346-1352`); the release panel shows a single V8 row (`src/_astro/src/components/play/release-panel.tsx:204-208`) |
| Inputs and claims per path | no | no | no | `calibrationEvidence` returns metrics plus `blockerRegistry` and `blockerReconciliation` (`calibration.ts:1661-1718`) and no component reads them |
| Independent verdicts | partial | no | no | `calibrationAcceptanceGate` reconciles bands and registry (`calibration.ts:1413-1485`), but `evaluateCalibration` sees only metrics (`gates.ts:971-1000`) |
| Agreement/disagreement banner | no | no | no | No surface states agreement; the V8 row is pass, fail or not evaluated with a single evidence string (`src/_elysia/app/src/validity-summary.ts:562-568`) |
| Skip-one-artifact probe | no | no | no | No probe state exists; the nearest reversible pattern is the Integrity "Try it" drawer (`integrity-desk.tsx:1877-1950`) |
| Release denial naming both verdicts | partial | no | no | `buildValidityRelease` names failed gate ids (`validity-summary.ts:590-598`), not two calibration verdicts |
| Advisory path labelled | no | no | no | The publishable badge is a single overall state (`release-panel.tsx:153-158`); no path is marked advisory |
| Gate status row | partial | no | no | V8 appears as a ladder row with "1 evidence item not published" (`release-panel.tsx:59-64`; `src/_astro/src/game/release-evidence.ts:69-75`) |
| Restore and re-evaluate | no | no | no | No probe UI exists |
| Empty state | no | no | no | No calibration component exists |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- No calibration data crosses the API: `DeskViews` (`src/_elysia/app/src/protocol.ts:2385-2481`) has no calibration slice and `ValiditySummaryView` carries only generic gate rows (`protocol.ts:412-419`).
- The two ledgers are reconciled in one engine function but never published as two verdicts: `calibrationAcceptanceGate` returns one `{ ok, status, reason, blockers }` (`calibration.ts:1413-1485`).
- Registry blockers do not gate V8: `evaluateCalibration` receives `evidence.v8.metrics` only (`gates.ts:549-551`, `:971-1000`), and `calibrationBlockers` is passed through the publication result without being part of `allowed` (`publish-gate.ts:66-79`, `:118-121`).
- `calibrationBlockerReconciliation` already separates registered, unregistered and stale blockers (`calibration.ts:1634-1659`), and no surface shows any of the three.
- The release panel's V8 row is `not-evaluated` when no release report is stored (`validity-summary.ts:551-560`), and the not-published entry gives only a one-line reason (`release-evidence.ts:69-75`).
- No player-facing string names the registry path or the band path, so "which ledger decided this" is unanswerable in the dashboard.
- `scripts/calibration-report.ts` is a file-writing tool, not a view.
- The glossary has no entry for "registry claim", "band acceptance", "verdict" or "advisory" (`src/_astro/src/game/glossary.ts`).

## Proposed UX

- **Calibration release card on the Integrity desk, Boundaries tab:** two side-by-side verdict chips - "Bands: pass" and "Registry: pass" - with an agreement banner and a "Compare" button. It earns its place because two green checks are only convincing if they were reached independently.
- **Path cards, never stacked behind one summary:** each card names what it checks ("band acceptance", "registry claims"), the artifacts it consumed, its verdict (pass / fail / not run), its last-built time, and its row count. Neither card can collapse the other.
- **Claim list:** claim id in a secondary line, rule and claimed support leading, the related band and whether the band verdict agrees.
- **Agreement banner:** "Paths disagree: registry says pass, bands say fail - release blocked", with each verdict linked to its card.
- **Skip probe card:** a picker of consumed artifacts, the expectation "the other path must not publish alone", and what a release would mean ("a finding"). A probe banner offers Restore in one action.
- **Release attempt panel:** the artifact each path consumed and the final verdict with its reason, kept as the receipt.
- **Gate status row:** "Both paths gate release" or "Registry path is advisory - does not gate".
- **Empty state:** "No calibration release evidence for this run. Build both paths from a seed-1 season."
- Primary flow: (1) the card shows both verdicts and whether they agree; (2) the player opens each path and reads its inputs and claims; (3) compares the verdicts on one screen; (4) skips one artifact in a labelled test; (5) attempts release and reads the denial; (6) restores the artifact and watches the paths agree again; (7) files a finding if a release ever succeeds while they disagree.

## Data and server needs

- Add a `CalibrationReleaseView` to `ValiditySummaryView` (`protocol.ts:412-419`) carrying per-path `{ path: 'registry' | 'bands', verdict, lastBuilt, artifacts, claims }`, `agreement: 'agree' | 'disagree' | 'one-missing'`, the skip probe state and the release `{ allowed, reason, verdicts }`.
- Project `calibrationAcceptanceGate` (`calibration.ts:1413-1485`) and `calibrationBlockerReconciliation` (`calibration.ts:1634-1659`) as the two paths; do not merge them into one boolean server-side.
- Make the registry path actually gate, or label it advisory in the protocol: today `calibrationBlockers` is returned but not consulted by `allowed` (`publish-gate.ts:66-79`, `:118-121`).
- Add `GET /api/runs/:runRef/calibration-release` beside the report and release routes (`src/_elysia/app/src/routes/runs.ts:684-704`) and a probe endpoint that omits one artifact on a copy.
- Keep probe state server-owned and restorable; a reload must not leave a phantom skip.
- Route a path or claim finding through the existing ledger (`integrity-plan.ts:686-780`) or an `InboxEntryView` (`protocol.ts:3256`).

## Accessibility

- Keyboard path: Integrity tab (`office-dialog.tsx:193-196`) -> path card -> claim row -> probe dialog; Escape returns focus to the originating card.
- Agreement, disagreement and not-run use icon plus text, never colour alone; both verdicts are always written out.
- Artifact and claim ids are copyable; counts and values use tabular figures with units.
- The agreement banner and probe result are live regions, so a state change is announced.
- Reduced motion: no animated transition when agreement changes; the new state appears directly.
- 360 px: the two path cards stack with their verdicts repeated, never a horizontally scrolling comparison.

## Player mental model and learnability

- **Prerequisites:** a release verdict can come from more than one evidence path; agreement means both paths reached the same decision.
- **Likely misconception:** "If one path passes, release is fine." The stricter path must win, and a missing artifact is not a pass.
- **First success:** build both reports and see them agree - or disagree - on one screen.
- **Teaching order:** paths -> inputs -> verdicts -> agreement -> skip probe -> release.
- **Safe practice:** the skip probe is labelled, reversible, and cannot publish anything.

## Usability risks

- **One path's verdict hides behind the other** - prevention: side-by-side cards with no shared collapse; recovery: open the hidden path from the banner.
- **A missing artifact is counted as a pass** - prevention: a distinct "not run" state; recovery: restore or re-run.
- **Disagreement is shown but release proceeds anyway** - prevention: release is disabled while the paths disagree; recovery: file a finding if it proceeds.
- **Claims are read as independent evidence** - prevention: each claim row shows the band it relates to and the band's verdict; recovery: open the band.
- **An advisory path is read as gating** - prevention: the gate status row names the advisory path; recovery: file a finding.
- **A disabled Publish with no reason** - prevention: the reason is written on the button; recovery: build the missing path.

## Emotional experience and pacing

- **Before:** skepticism - two green checks are only convincing if they were reached independently.
- **During:** diligence with a satisfying tension as the two verdicts are lined up.
- **After:** confidence when they agree; sharp concern when one path would have let a season through.
- **Peak and ending:** the peak is the skip probe exposing a path that can publish alone; the ending is an agreed release or a filed finding.

## Juice and feedback moments

- **Paths agree** (level 1): both verdict chips settle side by side with their inputs; reduced motion: instant settle; sound: none.
- **Paths disagree or skip conflict** (level 2): a calm amber banner with both verdicts; reduced motion: static banner; sound: one low note, opt-in.
- **Release accepted with both paths** (level 1 on the release panel, level 3 only as a Guided Farm milestone): a static stamp naming both verdicts - evidence surfaces stay at ledger level (`theories/juice-theory.md:284`); reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see both paths, or only the combined release verdict?
- When the paths disagree, is either authoritative - or is the answer always "neither until a human explains it"?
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
- [ ] Paths are named by what they check; registry path ids stay out of labels.
- [ ] A restore re-evaluates both paths in place, and the state change is announced.
- [ ] At 360 px no horizontal overflow, and axe is clean with the skip probe active.

## Core dependencies (out of scope)

- The calibration registry, its claims, the release gate and the report builder are engine authority (`src/farmbench/validity/calibration.ts`, `src/farmbench/validity/gates.ts`).
- Band acceptance is validity authority; both verdicts are computed there, not in the UI.
- The release workflow consumes both paths; the UI displays the verdicts and their reasons.
