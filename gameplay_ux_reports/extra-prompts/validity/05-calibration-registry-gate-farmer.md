# Calibration registry gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/05-calibration-registry-gate-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Not supported as a player-facing feature.** The engine models the two-path reconciliation — `CalibrationBlockerReconciliation` and `CalibrationAcceptanceGate` exist (`src/farmbench/validity/calibration.ts:378-385`) — and the dashboard even says exactly what is missing: "Registry and band verdicts side by side, their disagreement and the skip probe ... the run record carries one V8 verdict; the blocker-registry reconciliation is not persisted" (`src/_astro/src/game/release-evidence.ts:71-76`). V8 is a single row labelled "Simulation calibration" and is not-evaluated because the release report is never attached (`src/_elysia/app/src/validity-summary.ts:82`, `:97-111`, `:547-572`, `src/_elysia/app/src/routes/runs.ts:727`). There is no two-path comparison, no claim list, no agreement banner, no skip probe and no advisory label. The nearest reusable patterns are the catalog section's two-hash comparison with a "file a finding when they differ" instruction (`src/_astro/src/components/play/evidence-card.tsx:236-253`) and the Lens library's paired-arm cards (`lens-library.tsx:74-145`).

## What the prompt asks for

- **See both paths:** registry claims and band acceptance with the artifacts each consumes.
- **Inventory the claims:** every calibration claim from a seed-1 run tied to rule and band.
- **Build verdicts independently:** registry verdict from claims, band verdict from acceptance.
- **Surface disagreement:** never let one verdict hide the other.
- **Skip probe:** remove the artifact one path consumes and confirm the other cannot publish alone.
- **Fail closed:** release under conflict is denied and names both verdicts.
- **Know what is enforced:** an advisory path is labelled, never gating silently.
- **Surfaces:** Integrity desk Calibration release card, run-report Calibration section, release-panel gate row; brief Manual/AI views.
- **Controls:** paths named "registry claims" and "band acceptance" (never raw ids), skip probe picks a consumed artifact, Publish disabled only with the reason on its face.
- **Feedback:** verdicts are pass/fail/not run with last-built time; "not run" is never a pass; receipt keeps both verdicts and consumed artifacts.
- **Accessibility:** side-by-side cards that stack at 360 px, icon+text agreement states, copyable ids, focus return after restore.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two-path comparison card | no | no | no | No such card; V8 is a single gate row (`release-panel.tsx:39-87`) |
| Registry claim list | no | no | no | Engine reconciliation exists (`calibration.ts:378`) but no projection |
| Independent band verdict | no | no | no | `CalibrationAcceptanceGate` is engine-only (`calibration.ts:385`) |
| Agreement / disagreement banner | no | no | no | No banner; the generic missing-gate banner lists gate ids (`release-panel.tsx:161-175`) |
| V8 gate row | partial | partial | partial | "Simulation calibration" with state and verifier (`validity-summary.ts:82`, `:97-111`, `:547-572`) |
| V8 decidable in dashboard | no | no | no | No release report passed at `runs.ts:727`; gates become not-evaluated (`validity-summary.ts:555-562`) |
| "Not run" state | partial | partial | no | The generic state vocabulary has not-evaluated/not-reported (`release-panel.tsx:19-26`); no path-level "not run" |
| Skip probe | no | no | no | Probe families are gameplay actions (`integrity-plan.ts:334-376`) |
| Advisory path label | partial | partial | no | Catalog section has "advisory evidence, not a gate" (`evidence-card.tsx:225-228`); calibration has none |
| Consumed-artifact display | partial | partial | no | Gate drawer shows "artifact: not published" (`release-panel.tsx:101-104`) |
| Two-source comparison pattern | partial | partial | no | Catalog shows register hash vs run catalog hash with a finding instruction (`evidence-card.tsx:236-253`) |
| Paired-arm pattern | partial | partial | no | Lens library pairs careful/control hashes (`lens-library.tsx:74-145`) |
| Finding on disagreement | no | no | no | Findings cover NAV/cash/ids (`integrity-plan.ts:647-...`), not calibration conflicts |

## Gaps

- **No two-path surface.** The engine has reconciliation types (`calibration.ts:378-385`) but the dashboard's only calibration trace is "not published" (`release-evidence.ts:71-76`).
- **V8 cannot be decided.** `runs.ts:727` passes no release report; `buildValidityRelease` marks V8 `not-evaluated` (`validity-summary.ts:547-572`, `:579-613`).
- **No claim inventory or last-built time.** Neither registry claims nor band results are projected; a path cannot be inspected.
- **No agreement state.** The UI has no "paths disagree" concept and therefore cannot block on it.
- **No skip probe or restore.** The fail-closed demonstration cannot be performed.
- **No "not run" path state.** The generic gate states distinguish not-evaluated from fail (`release-panel.tsx:19-26`), but there is no per-path verdict to hold it.
- **No advisory label for calibration.** The catalog badge (`evidence-card.tsx:227`) is the pattern, not the implementation.
- **No glossary terms.** Registry claim, band acceptance and advisory are undefined; the glossary defines gameplay terms (`glossary.ts:979-1002`).

## Proposed UX

- **Calibration release card in the Integrity desk:** two side-by-side path cards titled "Registry claims" and "Band acceptance", each showing consumed artifact, verdict (`pass / fail / not run`), last-built time and its claim/band count. Above them an agreement banner: "Paths disagree: registry says pass, bands say fail — release blocked", with each verdict linked. Reuse the two-hash comparison layout from the catalog section (`evidence-card.tsx:236-253`) and the paired-arm card from the Lens library (`lens-library.tsx:74-145`).
- **Claim list:** claim id in secondary text, leading with rule and claimed support, the band it relates to, and the band verdict beside it — so a claim never reads as independent evidence.
- **Skip probe:** a labelled control separate from Publish — "Test: omit one consumed artifact" — showing which path loses its input and the expectation "the other path must not publish alone". A persistent banner stays until Restore; Restore re-evaluates both paths in place and announces the new state.
- **Release attempt:** Publish is disabled while a path is `not run` or the paths disagree, with the reason on its face. On success, the receipt names both verdicts and consumed artifacts; on denial it names the disagreeing path and both verdicts.
- **Gate status row:** "Both paths gate release" or the specific advisory path, in words beside the V8 row.
- **Evidence section:** add a Calibration release section to `EvidenceCard` with the two verdicts, claims, reconciliation result and probe history.
- **Primary flow:** open Calibration release → inspect both paths → compare verdicts → run skip probe → attempt release → read denial → Restore → file finding if a path could publish alone.

## Data and server needs

- Project a `CalibrationReleaseView` from `CalibrationBlockerReconciliation` / `CalibrationAcceptanceGate` (`calibration.ts:378-385`): each path's consumed artifact, verdict, last-built time, claims/bands and an advisory flag.
- Attach the release report to the run so V8 can be pass/fail (`runs.ts:727`, `validity-summary.ts:579-613`) and rename the label to "Calibration — registry vs bands" (`validity-summary.ts:82`).
- Expose a skip-probe endpoint on practice copies and a restore action; both verdicts must be recomputed and returned, not inferred by the UI.
- Publish which path is enforced versus advisory; the UI cannot know (`gates.ts:208-222`).
- Attach findings to the run through the existing ledger (`integrity-plan.ts:647-...`).
- Privacy: claim ids and artifact refs are operator metadata; seeds stay as digests (`baseline-evidence.ts:45-47`).

## Accessibility

- Keyboard path through both path cards and the probe dialog; focus returns to the originating card after restore.
- Agreement, disagreement and not-run states are icon + text with both verdicts written out; a verdict is never colour-only.
- Claim ids, artifact refs and counts use tabular figures and copy in full.
- Reduced motion: no animated transition when the agreement state changes; the new state appears directly.
- First-use tooltips and glossary entries for registry claim, band acceptance, verdict and advisory.
- 360 px: the two cards stack with each verdict repeated; no horizontal comparison scroll. Axe clean with the skip probe active; 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a release verdict can come from more than one evidence path; agreement means both reached the same decision independently.
- **Likely misconception:** "If one path passes, release is fine." The stricter path wins, and a missing artifact is not a pass.
- **First success:** build both reports and see them agree — or disagree — on one screen.
- **Teaching order:** paths → inputs → verdicts → agreement → skip probe → release.
- **Safe practice:** the skip probe is labelled, reversible and cannot publish anything.

## Usability risks

- **One path's verdict hides behind the other** — prevention: side-by-side cards with no shared collapse; recovery: open the hidden path from the banner.
- **A missing artifact counted as a pass** — prevention: a distinct "not run" state; recovery: restore or re-run.
- **Disagreement shown but release proceeds** — prevention: Publish disabled while paths disagree; recovery: file a finding if it proceeds.
- **Claims read as independent evidence** — prevention: each claim row shows its band and the band's verdict; recovery: open the band.
- **An advisory path read as gating** — prevention: gate status row names the advisory path; recovery: file a finding.
- **"Not run" read as pass** — prevention: "not run" text and disabled Publish with that reason; recovery: build the missing path.

## Emotional experience and pacing

- **Before:** skepticism — two green checks only convince if reached independently.
- **During:** a satisfying tension as the verdicts are lined up.
- **After:** confidence when they agree; sharp concern when one path would have let a season through.
- **Peak and ending:** the skip probe exposing a path that can publish alone; the ending is an agreed release or a filed finding. Evidence stays level 0–1.

## Juice and feedback moments

- **Paths agree** (level 1): both verdict chips settle side by side with their inputs; reduced motion: instant; sound: none.
- **Paths disagree / skip conflict** (level 2): a calm amber banner with both verdicts; reduced motion: static; sound: one low note, opt-in.
- **Release accepted with both paths** (level 2, milestone stamp): a static stamp naming both verdicts; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see both paths, or only the combined release verdict?
- When the paths disagree, which is authoritative — or is the answer "neither until a human explains it"?
- Can the two paths legitimately disagree, and how should that be explained rather than treated as a bug?
- How should "not run" be shown so it never reads as "passed"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Both paths' verdicts and consumed artifacts are visible side by side.
- [ ] A disagreement blocks release and names both verdicts.
- [ ] Skipping one artifact cannot let the other path publish alone.
- [ ] A path that did not run shows "not run", never pass.
- [ ] An advisory path is labelled and never counted as gating.
- [ ] Paths are named by what they check; raw ids stay out of labels.
- [ ] A replacement or restore re-evaluates both paths in place and announces the change.
- [ ] At 360 px no horizontal overflow, and axe is clean with the skip probe active.

## Core dependencies (out of scope)

- The calibration registry, its claims and the report builder are engine authority (`calibration.ts:378-385`).
- Band acceptance is validity authority; both verdicts are computed there, not in the UI (`gates.ts:208-222`).
- The release workflow consumes both paths; the UI displays verdicts and reasons (`validity-summary.ts:547-613`).
- Whether one path is advisory is server/CLI wiring, not a UI toggle.
