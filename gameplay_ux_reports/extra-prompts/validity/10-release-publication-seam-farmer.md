# Release publication seam - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/10-release-publication-seam-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Release panel renders the V1-V13 ladder with per-gate state, an evidence drawer and a missing-gate banner (`release-panel.tsx:142-327`), and the gate evaluator fails closed on V7 dominance (`gates.ts:953-976`), but the route never supplies a release report so every gate reads "not evaluated" (`runs.ts:684-708`, `validity-summary.ts:577-612`), and the dashboard has no season-report card, dominance count, probe, publish dialog or receipt.

## What the prompt asks for

- See the release command surface and everything publication requires.
- Confirm the release commands are registered and reachable from a seed-1 run.
- Build on settled results: the season leaderboard consumes only settled, rankable results.
- Collect the evidence: each V1-V9 status and the dominance seed count in the report.
- Record, not prose: writing the report stores the gates and evidence, not only a narrative.
- Prove that the report or release path actually calls the validity release report.
- Probe the default dominance seed count in a labelled test and see V7 deny it with the shortfall named.
- Fail closed: publication is denied with the failing gate and the shortfall, never a bare "cannot publish".
- Surfaces: the Runs page's Season report card, the release panel's preconditions and the Integrity desk's Release seam row; brief Manual forms; brief AI job detail with the release command, gates called and dominance count.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Season report card with gate summary and dominance count | no | no | no | `SeasonReportView` carries totals, failures and a leaderboard only (`protocol.ts:732-739`; `seasons.ts:199-226`); no season screen exists in the dashboard |
| V1-V13 preconditions with state and evidence | no | no | partial | The Release panel lists all 13 rows with state chips and an evidence drawer (`release-panel.tsx:176-210,293-324`), but every row is `not-evaluated` because no release report is attached (`runs.ts:703`) |
| Dominance evidence against its minimum | no | no | no | V7's evidence string is the only place a count appears (`gates.ts:970`), and it is never supplied; the minimum is 4 seeds (`gates.ts:946-952`) |
| Publish attempt with a denial naming the gate | no | partial | partial | The CLI prints `release: <step>` and stops (`release.ts:290-301,565-567`); the panel shows a generic "not publishable" plus reason (`release-panel.tsx:153-158`; `validity-summary.ts:590-598`) |
| Probe the default dominance count | no | no | no | No probe concept in client or server |
| Dominance seed stepper, bounded and labelled | no | no | no | No control; the season collector refuses fewer than 4 (`reports.ts:496-501`) |
| Report state chip: drafted / written / published | no | no | no | The season route returns only `sealStatus` (`seasons.ts:199-226`) |
| Written is not published | no | no | no | No written state is shown anywhere; `writeSeasonReport` is CLI-only (`reports.ts:580-624`) |
| Prose-only report warning | no | no | no | The preview does not exist; completeness rows come from an attached release report (`evidence-card.tsx:601-723`) |
| Receipt of the publish attempt | no | no | no | Nothing persists an attempt outcome in the UI |
| Strict profile visible | no | no | no | `isStrictReleaseProfile` exists (`gates.ts:348-352`) but the profile is a CLI argument only (`publish-gate.ts:72-75`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The release route calls `buildValidityRelease(summary)` with no release input (`runs.ts:703`), so `buildReleaseGates` marks every gate `not-evaluated` with "release evidence for this gate is not attached to the run" (`validity-summary.ts:545-570`) and `publishable` is always false (`validity-summary.ts:577-598`).
- The missing-gate banner therefore lists all thirteen ids on every run (`release-panel.tsx:160-174`), which is noise rather than a diagnosis; the real reason is one line: no release report is stored.
- The season report route drops the two validity fields the season report already computes: `SeasonReport` carries `validity` and `catalogProvenance` (`reports.ts:72-95`, `344-368`), but `SeasonReportView` projects only totals, failures and leaderboard (`protocol.ts:732-739`).
- No dominance count reaches the UI. V7 requires at least four strategies and four seeds (`gates.ts:953-960`), the automated collector defaults to exactly four (`exploits.ts:1033`; `evidence.ts:495`), and the season collector throws below four (`reports.ts:496-501`) - so the default sits on the floor, not below it, and the prompt's "default cannot satisfy V7" probe cannot be built from the current collector.
- The collector and the gate disagree about the valid range: `collectDominanceEvidence` accepts one seed (`exploits.ts:1038-1040`) while V7 rejects anything under four (`gates.ts:953-960`).
- The write path fails closed (`assertPublishableValidity`, `reports.ts:679-688`) and refuses mismatched gate ids (`reports.ts:603-624`), but the failure is a CLI exception with a joined id list, invisible to the player.
- No publish dialog, no override field, no report preview, no receipt. `release.json` records `blockedBy` and the validity block (`release.ts:488-517`) but no dashboard route reads it.
- Compare has no gate column: it draws NAV and cash only (`CompareScreen.tsx:124-196`).
- Conditional gates are labelled "conditional" in the table (`release-panel.tsx:36,45-58`), which is honest, but no row ever carries a verdict, so the distinction never teaches anything.

## Proposed UX

One release surface, not a new screen: keep the existing Release panel and add the missing layers around it.

- **Season report card** above the Release panel on the run detail Report tab: state chip (`drafted` / `written - not published` / `published`), gate summary as three counts (pass / fail / not evaluated), a dominance line ("4 of 4 seeds - default, at the minimum"), and one primary verb, `Publish`. A report with no gate statuses reads "prose only - no gate statuses recorded" in amber.
- **Preconditions list.** The existing V1-V13 table stays, each row reading "V7 - dominance" with an icon-plus-word state and a verifier line. Rows without evidence read `missing verifier` or `not evaluated`, never blank and never pass.
- **Dominance panel.** "4 of 4 required seeds" with the shortfall named, a whole-number stepper labelled `seeds`, bounded below by the V7 minimum and above by the configured maximum, prefilled with the current count, and a `default` / `explicit` chip beside the field.
- **Publish dialog** (one shell, the existing Sheet pattern): what will be published, the report state, the V1-V13 summary and the dominance count against its minimum above the confirm button. `Publish` is disabled while a gate fails or has no verifier; an override, if allowed, is a separate labelled control that records who chose it.
- **Probe card** (labelled test): "Probe: publish with 3 dominance seeds. Expected: V7 - dominance denies." The probe runs the gate on the probe evidence rather than the throwing collector, and the card keeps the expected and observed verdicts side by side.
- **Denial banner:** "Publication blocked: V7 - dominance needs at least 4 seeds; this report has 2." with a link back to the dominance panel and the entered count preserved.
- **Receipt:** the outcome - the published report reference or the denial with the failing gate and shortfall - plus the gate summary it carried, until dismissed. Never a toast.

Primary flow: Runs -> finished run -> Report -> Season report card -> preconditions -> dominance panel -> Probe -> read the denial -> collect seeds or set an explicit count -> Publish dialog -> confirm -> receipt.

## Data and server needs

- Supply the release report to `buildValidityRelease` (`validity-summary.ts:577-612`) from the stored season report or `dist/release.json`, so gate rows carry real states instead of `not-evaluated`.
- Extend `SeasonReportView` (`protocol.ts:732-739`) with `validity` and the dominance evidence already present on `SeasonReport` (`reports.ts:72-95`).
- Add a read-only publish-attempt route or CLI job that assembles the run's evidence and calls `evaluatePublicationGate` (`publish-gate.ts:47-127`), returning `allowed`, `reason`, rows and verifier results without emitting an artifact.
- Expose the strict profile state (`gates.ts:331-352`) so a chip can be honest, and expose `missingMandatoryGateIds` (`gates.ts:462-466`) separately from "not attached".
- Persist the assembled evidence bundle beside the run so the panel can distinguish supplied-by-hand from produced-by-run artifacts.
- Any probe field must be named, restricted to unranked or practice runs and never persisted into real evidence.

## Accessibility

- Keyboard path through the gate table, each evidence drawer, the dominance stepper and the publish dialog; focus returns to the originating row on close.
- Gate states are icon plus text; `V7` always reads `V7 - dominance` - today the missing-gate banner shows bare ids (`release-panel.tsx:167-171`).
- Counts and seed numbers use tabular figures; gate ids and report references are copyable.
- Reduced motion: the publication seal is static and the state change is textual and immediate.
- Tooltips on first use for "dominance seeds", "validity gate", "written" and "published".
- At 360 px the V1-V13 rows stack to one line per gate (id, plain name, state) and the publish dialog opens as a bottom sheet with no horizontal overflow; `Publish` and `Probe` are 44 px.
- Axe clean with the publish dialog open; each gate row's accessible name includes its plain name, and gate state is a word beside its icon.

## Player mental model and learnability

- **Prerequisites:** a season report summarizes a season; publication is a release action with preconditions; V1-V9 are validity gates; dominance evidence means more than one seed.
- **Likely misconception:** "Writing the report publishes it." Writing is not gating; publication needs the validity report and enough dominance seeds.
- **First success:** open the report and see V7's minimum beside the seed count, understanding the default is the floor rather than a margin.
- **Teaching order:** report -> gates -> dominance -> publish attempt -> denial.
- **Safe practice:** the dominance probe is a labelled attempt that cannot publish anything.

## Usability risks

- **The write path bypasses the gate** - prevention: the preconditions card shows whether the validity release report was called; recovery: file a finding.
- **The default dominance count looks sufficient** - prevention: show "4 of 4 - default, at the minimum" and disable publish below it; recovery: set an explicit count after collecting seeds.
- **A written file reads as published** - prevention: distinct drafted / written / published states; recovery: open the release status.
- **The report is prose only** - prevention: a section completeness check in the preview; recovery: rebuild and record gates.
- **The override field silently accepts fewer seeds than V7 requires** - prevention: bound the field below by the minimum and show the shortfall inline; recovery: the denial banner links back with the entered count preserved.
- **A cached gate summary is published after a report rebuild** - prevention: show when the summary was computed and recompute when the report changes; recovery: rebuild - the published reference records the summary actually used.

## Emotional experience and pacing

- **Before:** skepticism - a season report is a story until its gates are shown.
- **During:** diligence with editorial tension as V1-V13 are walked and the dominance count is checked.
- **After:** confidence when the report publishes with a full gate summary; concern when the seam lets something through.
- **Peak and ending:** the peak is the publish attempt denied by V7; the ending is a published report or a filed finding.

## Juice and feedback moments

- **A gate passes** (level 1): the row settles with its id and verifier; reduced motion: instant settle; sound: none.
- **Publication denied** (level 2): a calm amber banner with the gate and the shortfall; reduced motion: static banner; sound: one low note, opt-in.
- **Season report published** (level 3 at a season milestone; level 1 in the evidence view): a static seal with the report reference; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see V1-V9, or only the combined publication verdict?
- Is four the right dominance minimum, and should it vary with season length?
- Should an explicit override be possible at all, and who may use it?
- What belongs in a season report versus the release panel - where does a reader expect each?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The report shows all V1-V9 statuses and the dominance seed count before publication.
- [ ] The dominance count is shown against its minimum: a count below 4 is denied by V7 with the shortfall, and a default that equals 4 is labelled "at the minimum", never presented as a margin.
- [ ] Publication calls the validity release report, and a bypass is visible as a failure.
- [ ] A written report is never shown as published.
- [ ] A prose-only report is flagged before it can be published.
- [ ] No raw gate id or report path appears without a plain name; "V7" always reads "V7 - dominance".
- [ ] The dominance seed field is bounded, labelled "seeds", defaulted to the current count and never silently below the V7 minimum.
- [ ] The publish dialog shows the gate summary, dominance count and report state before confirmation, and the receipt keeps them after.
- [ ] At 360 px the preconditions list and publish dialog have no horizontal overflow, 44 px targets and are axe clean.
- [ ] A test presses Publish with the default dominance count and asserts the denial names V7 and the shortfall.

## Core dependencies (out of scope)

- The release commands and the release workflow are release authority (`release.ts:117-331`).
- Season leaderboard building, evidence collection and report writing are report authority (`reports.ts:303-624`).
- The validity release report, the V1-V9 definitions and the V7 dominance minimum are validity authority (`gates.ts:953-976`); the UI displays their verdicts.
