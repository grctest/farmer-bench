# Errata rerun and retention - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/16-errata-rerun-and-retention-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the errata policy, adapter-drift detection, replacement-only retention and the release rerun gate exist (`errata.ts:32-42`, `bundles.ts:86-116`, `retention.ts:74-111`, `scripts/release.ts:78-115`), but the dashboard projects none of them: provenance is a generic key/value map (`evidence-card.tsx:100-109`), the runs table hides `failureClass` (`RunsScreen.tsx:120-170`), and there is no errata, retention or wiring surface.

## What the prompt asks for

- The policy visible: no overwrite, and a rerun required after a rule change.
- Drift detection when `rulesHash` or `scoringHash` changes, creating a new-entry requirement.
- A rule change demanding fresh runs; errata cannot stand in.
- Replacement bounded to `harness_error`; a `provider_failure` may not be replaced.
- A replaced harness attempt keeps its original seed and evidence.
- Leaderboard, season report and release consulting drift, rerun and replacement rules.
- Stale evidence refused at release, or the gap labelled advisory.
- Explicit outcome labels and an honest "not recorded" state.
- Surfaces: the Integrity Errata and retention card, the run report's Provenance section and a release freshness entry; brief Manual forms; a brief AI job detail.
- Accessibility: keyboard path, icon + text, tabular copyable hashes, reduced motion, first-use tooltips.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Freshness card with rule hash and state | no | no | no | The Integrity desk has no freshness card (`integrity-desk.tsx:244-676`); `RunManifestView` carries `rulesetId` only (`protocol.ts:156-165`) |
| Provenance hashes visible | partial | no | no | `rulesHash`/`scoringHash` are in `PROVENANCE_FIELDS` (`redact.ts:22-24`) and render as flat rows (`evidence-card.tsx:100-109`); nothing compares or explains them |
| Drift detection and new-entry requirement | no | no | no | `detectAdapterDrift` (`bundles.ts:86-116`) sets `requiresNewEntry` (`:108-115`); no view consumes it |
| Rerun notice ("errata cannot stand in") | no | no | no | `requiresRerunForRuleChange` (`errata.ts:114-118`) and `errataGateEvidence` (`:128-144`) are not projected |
| Retention list with outcome and retained seed | no | no | no | `RetainedEvidenceRecord` and `EvidenceIndex` (`retention.ts:5-20`) are indexed by `indexRetainedEvidence` (`:23-52`) |
| Replacement bounded to `harness_error` | no | partial | no | `assertReplacementOnlyForHarnessError` (`retention.ts:74-97`); `replaceHarnessFailedAttempt` (`season/manager.ts:276-334`) is CLI authority |
| Original seed and evidence retained | no | no | no | The replacement links `replacementOfRunId` (`season/manager.ts:316-329`) and close checks same-seed (`:400-417`); not projected |
| Outcome label (`harness_error` / `provider_failure` / not recorded) | no | no | no | `SeasonAttemptView.failureClass` exists (`protocol.ts:285-296`) but the runs table shows `outcome` only (`RunsScreen.tsx:143`) |
| Wiring panel: leaderboard, report, release | no | no | no | The leaderboard rejects adapter drift (`season/reports.ts:276-296`); the release rerun gate (`scripts/release.ts:78-115`); no UI state |
| Stale evidence refused at release | no | partial | no | `evaluateRuleChangeRerun` blocks with `rule-change-rerun` (`scripts/release.ts:286-289`); CLI only |
| Advisory label | no | no | no | No freshness state is rendered |
| Journal / inbox entry | partial | partial | no | `InboxEntryView` (`protocol.ts:1179-1189`) via `journal-panel.tsx`; no errata action writes one |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- No Errata and retention card; `integrity-plan.ts` has no freshness or retention model.
- `DeskViews` has no validity slice (`protocol.ts:931-...`), and no Elysia route exposes errata, drift or replacement.
- Rule hashes reach the run report only through the provenance map when the result record carries them (`redact.ts:22-24`, `:126-144`); the manifest has only `rulesetId` (`protocol.ts:156-165`). "Which hash changed" cannot be answered on a run page.
- The retention assertions are throw-only (`retention.ts:74-97`, `:99-111`) and produce no structured result a UI could render.
- The runs table hides `failureClass` even though `SeasonAttemptView` carries it (`protocol.ts:285-296`), and the protocol has no `replacedByRunId`/`replacementOfRunId`, so a harness failure and its replacement look like unrelated runs.
- The season report route returns totals, failures and a leaderboard only (`protocol.ts:374-381`); the write-path rules that throw on drift or a bad replacement (`season/reports.ts:593-630`, `:638-676`) never reach the dashboard, and the leaderboard route merely returns a reason string on error (`seasons.ts:120-141`).
- The release rerun gate reads `changedRules` and manifests from CLI options (`scripts/release.ts:78-115`); no dashboard shows the fresh/stale split.
- Manual mode has no errata form; `action-catalog.ts` has no validity action.
- The AI cockpit cannot show the rule hash, retained seed or replacement (`AIScreen.tsx`, `RunDetail.tsx`).
- No probe, banner or restore path exists.

## Proposed UX

- **Integrity desk, Errata and retention card:** short copyable `rulesHash` and `scoringHash`, an evidence-age line and a state chip Current / Stale / Rerun required. "Retained attempts: N" links to the list.
- **Drift panel:** the changed hash with old and new values, when it changed, and the new-entry requirement it creates.
- **Rerun notice:** "This rule change requires fresh runs. Errata cannot stand in for a rerun." with a Start a fresh run action.
- **Retention table:** Attempt | Outcome | Replaceable | Retained seed | Evidence | Replaced by. Outcome chips are `harness_error`, `provider_failure` or "not recorded"; only the first enables Replace.
- **Replacement flow:** a before/after comparison showing the original seed reference and evidence kept beside the replacement.
- **Provider-failure probe (labelled test):** pick a `provider_failure` attempt, read "Expected: rejected", and "Acceptance would be a finding". A banner offers Restore.
- **Republish-old-evidence probe:** attempt to republish pre-change evidence; the refusal names the rule change.
- **Wiring panel:** separate rows for Leaderboard, Season report and Release, each consulting yes/no.
- **Empty state:** "No archived evidence for this run. Finish a seed-1 season to retain one."
- Primary flow: Integrity -> Errata -> read hashes and state -> open drift -> republish probe -> read refusal -> replace a harness failure -> see the retained original -> probe a provider failure -> read rejection -> check wiring -> attempt release -> restore -> file a finding if stale evidence was accepted.

## Data and server needs

- A bounded `FreshnessView`: `rulesHash`, `scoringHash`, `state: 'current' | 'stale' | 'rerun-required'`, `changedAt`, `rerunRequired`, `retained: { attemptId, outcome, replaceable, retainedSeedRef, evidenceRef, replacementOf? }[]`, `wiring: { leaderboard, seasonReport, release }` and `probes`.
- Routes such as `GET /api/seasons/:seasonId/freshness` and `POST .../freshness/republish-probe` (plus `.../replacement-probe`, `.../restore`) in `src/_elysia/app/src/routes/seasons.ts`, backed by `errataGateEvidence` (`errata.ts:128-144`), `indexRetainedEvidence` (`retention.ts:23-52`) and `assertReplacementChain` (`retention.ts:99-111`).
- The replacement action reuses `assertReplacementOnlyForHarnessError` (`retention.ts:74-97`) rather than re-checking in React; the UI displays its structured outcome.
- Probes operate on a server-side copy of the archive index and are reversible; no archive entry is overwritten (`ERRATA_VERSION_POLICY.overwriteHistoricalEvidence` is false, `errata.ts:32-42`).
- A stale acceptance or a bad replacement posts an `InboxEntryView` (`protocol.ts:1179-1189`).
- Seeds are sensitive: show a retained seed *reference* or hash, never the seed; `redactSeeds` (`observation.ts:77-91`) must keep dropping seed keys.
- Project `failureClass`, `replacedByRunId` and `replacementOfRunId` in `SeasonAttemptView` (`protocol.ts:285-296`) so the table can be honest.

## Accessibility

- Keyboard path through the freshness card, retention list and probe dialogs; focus returns to the originating row.
- Current, stale, rerun-required, replaceable and rejected states use icon + text, never colour alone.
- Hashes and seed references use tabular figures and are copyable; long hashes wrap visually but copy in full.
- Reduced motion: no stamp animation on a stale mark; the state change is textual and immediate.
- "Errata", "retention", "harness error" and "provider failure" get first-use tooltips.

## Player mental model and learnability

- **Prerequisites:** evidence is tied to the rules that produced it; an erratum corrects text; a rerun produces new evidence; replacement is only for harness failures.
- **Likely misconception:** "errata can fix old evidence" or "any failed attempt can be replaced". The notice and the disabled Replace button must say otherwise.
- **First success:** change a hash and see the evidence marked stale with a rerun requirement.
- **Teaching order:** provenance -> drift -> rerun -> retention -> replacement probe -> release.
- **Safe practice:** both probes are labelled and reversible; no archive entry is overwritten.

## Usability risks

- **Stale evidence looks current** - prevention: the rule hash sits beside the evidence with a stale badge; recovery: rerun.
- **A provider failure is replaced** - prevention: the outcome label and a disabled Replace action; recovery: file a finding.
- **A replacement drops the original seed** - prevention: retained evidence is shown before and after the swap; recovery: file a finding.
- **Drift is detected but never consulted** - prevention: the wiring panel shows each consumer; recovery: file a finding.

## Emotional experience and pacing

- **Before:** skepticism - an archive entry is only as good as the rules it ran under.
- **During:** diligence, with a curator's care as hashes and outcomes are checked.
- **After:** confidence when stale evidence is refused; concern when the archive let it through.
- **Peak and ending:** the peak is stale evidence refused at release; the ending is fresh evidence or a filed finding.

## Juice and feedback moments

- **Evidence is current** (level 1): the card settles with its rule hash; reduced motion: instant settle; sound: none.
- **Stale evidence is refused** (level 2): a calm amber card naming the rule change; reduced motion: static card; sound: one low note, opt-in.
- **A fresh bundle is released** (level 3, milestone): a static stamp with the current hash; reduced motion: the same stamp; sound: quiet completion, opt-in.

## Open questions

- Should students see rule hashes, or only "evidence is stale"?
- What counts as a rule change - only hashes, or also catalog and calibration edits?
- Should an erratum ever publish without a rerun, and with what warning?
- How long should replaced evidence be retained - one replacement, or the whole chain?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A changed `rulesHash` or `scoringHash` marks evidence stale and requires a rerun.
- [ ] A `provider_failure` attempt cannot be replaced; a `harness_error` attempt can, with its original seed and evidence retained.
- [ ] Reports and release consult drift, rerun and replacement rules, and the UI shows each.
- [ ] Stale evidence cannot be published.
- [ ] An unrecognized outcome shows "not recorded" and is not replaceable.

## Core dependencies (out of scope)

- Rule-change detection, the rerun requirement and the retention assertions are validity authority (`src/farmbench/validity/errata.ts`, `retention.ts`, `bundles.ts`).
- Replacing a harness-failed attempt is season-manager authority (`season/manager.ts:276-334`); the UI displays the swap and the retained original.
- Reports and the release workflow consume these rules; the UI shows whether they do and what they decided.

## Progress (2026-12-13)

- **Ledger:** **Not supported** · status `triage` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - No Errata and retention card; `integrity-plan.ts` has no freshness or retention model.
  - `DeskViews` has no validity slice (`protocol.ts:931-...`), and no Elysia route exposes errata, drift or replacement.
  - Rule hashes reach the run report only through the provenance map when the result record carries them (`redact.ts:22-24`, `:126-144`); the manifest has only `rulesetId` (`protocol.ts:156-165`). "Which hash changed" cannot be answered on a run page.
  - The retention assertions are throw-only (`retention.ts:74-97`, `:99-111`) and produce no structured result a UI could render.
  - The runs table hides `failureClass` even though `SeasonAttemptView` carries it (`protocol.ts:285-296`), and the protocol has no `replacedByRunId`/`replacementOfRunId`, so a harness failure and its replacement look like unrelated runs.
  - The season report route returns totals, failures and a leaderboard only (`protocol.ts:374-381`); the write-path rules that throw on drift or a bad replacement (`season/reports.ts:593-630`, `:638-676`) never reach the dashboard, and the leaderboard route merely returns a reason string on error (`seasons.ts:120-141`).
  - The release rerun gate reads `changedRules` and manifests from CLI options (`scripts/release.ts:78-115`); no dashboard shows the fresh/stale split.
  - Manual mode has no errata form; `action-catalog.ts` has no validity action.
  - The AI cockpit cannot show the rule hash, retained seed or replacement (`AIScreen.tsx`, `RunDetail.tsx`).
  - No probe, banner or restore path exists.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
