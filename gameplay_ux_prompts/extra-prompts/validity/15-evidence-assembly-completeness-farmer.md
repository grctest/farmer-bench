# Evidence assembly completeness - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/15-evidence-assembly-completeness-farmer.md`. Focus: the Guided Farm / evidence experience of seeing that a bundle is complete only when every section is present and passing, and that release paths honor it.

## Player fantasy

You are the release clerk with a nine-item manifest. A bundle is complete only when every section is present and passing - and no hand-supplied file may stand in for a missing one. You get to remove one section and find out whether the release still goes out or stops at the desk.

## Goals

- **See the manifest:** the nine mandatory sections, by gate id and plain name.
- **Assemble honestly:** a partial input leaves absent sections absent - never defaulted to pass.
- **Collect what can be collected:** know which sections are generated automatically and which stay opt-in, and that a skipped check fails closed.
- **Define complete:** all nine sections present *and* all passing.
- **Name the gap:** the missing-section report returns the specific gate ids.
- **Probe a partial bundle:** remove one section through a base merge; the release must block.
- **Wire the release:** the release workflow consults completeness at all.
- **Never mask:** an externally supplied section is labelled and cannot hide a missing one.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Evidence bundle card, the run report's Evidence section, and the completeness entry on the release panel.
- **Manual:** the validity forms for assembling and inspecting a bundle - brief.
- **AI cockpit:** the job detail showing which sections were collected, supplied or skipped - brief.

## Core loop

1. **Notice** the Evidence bundle card: sections present, sections passing and the missing ids.
2. **Open** a section and read its source: collected, supplied or absent.
3. **Assemble** from a partial input and confirm nothing is defaulted.
4. **Collect** the automated evidence and see which sections remain opt-in.
5. **Check** completeness - present and passing - and read the missing ids.
6. **Remove** one section through a labelled base merge.
7. **Attempt** release and read the block - or file a finding if it publishes.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open evidence bundle | Integrity > Evidence | Run | Nine-section checklist and completeness |
| Inspect a section | Checklist row | Gate id | Source, present state, passing state |
| Assemble from input | Evidence > Assemble | Partial bundle input | Sections kept absent rather than defaulted |
| Collect automated evidence | Evidence > Collect | Fixed-seed season | Generated sections, opt-in sections, skips |
| Check completeness | Evidence > Check | - | Complete, or the specific missing gate ids |
| Remove one section | Evidence > Probe (labelled test) | Gate id via base merge | A bundle missing one section |
| Attempt release | Release > Publish | - | Denied with the missing ids, or released |
| Restore the bundle | Probe banner > Restore | - | The real bundle returns |
| File a finding | Evidence > File finding | Section or wiring | A finding attached to the run |

- **Checklist controls:** the nine rows filter by state (missing / failing / supplied) and the removal probe picks one gate id from the checklist with its plain name - never a free-text id.
- **Bundle input:** Assemble reads a bundle through a file picker with the path shown read-only, and the partial input is labelled with which sections it carries before assembly.

## Screens and panels

- **Nine-section checklist:** gate id, plain name, present, passing, source (collected / supplied / absent) and state.
- **Completeness summary:** "7 of 9 sections present; 6 passing" with the missing and failing ids listed - never just a percentage.
- **Assembly panel:** per section, where it came from and whether it was defaulted - the answer must always be "no".
- **Collection panel:** which sections automated collection produced, which stayed opt-in, and which checks were skipped with the reason.
- **Base merge warning:** an externally supplied section is labelled "supplied", and the underlying missing section is still shown.
- **Release wiring panel:** "Release consults completeness" or "Not consulted", never a generic checkmark.
- **Empty state:** "No evidence bundle for this run. Collect evidence from a seed-1 season."

## Feedback and consequences

- **Before commitment:** present, passing and missing ids are visible before a release attempt; the partial probe is marked as a test.
- **After commitment:** a denial names every missing or failing gate id; a release lists all nine as present and passing.
- **Present is not passing:** the summary always reports both counts, and a bundle with nine present but one failing is incomplete.
- **Honest unavailable:** a section that cannot be collected shows "not collected" and counts as missing - never pass.
- **Never hide:** a supplied section masking a missing one, a skipped check counted as pass, or a completeness check release never calls.
- **Deal before commitment:** the "present / passing / missing" summary and the exact gate ids are visible before Assemble and before Release, not only in the denial.
- **Receipt:** after an assembly or release attempt the bundle card keeps the nine rows, the missing ids and the release verdict, until dismissed - a partial bundle is never replaced by a bare percentage.

## Progression and unlocks

- **New player:** sees "evidence: complete / incomplete" on their run.
- **Mid game:** the nine-section checklist unlocks after the first release attempt.
- **Later:** the partial probe and finding workflow unlock.
- **Expert:** bundle history across runs, with missing and failing ids marked.

## Failure and recovery

- "Evidence bundle incomplete: V3, V5 and V8 are missing." -> Collect or supply them; the rows stay visible.
- "All nine sections are present but V6 is failing." -> Completeness needs passing as well; open V6.
- "The release workflow does not consult completeness." -> That is a finding; the wiring panel stays amber.
- "A base file supplied V4, masking that it was never collected." -> That is a finding; the source label stays "supplied".
- Restoring the probe returns the real bundle; nothing published is edited.

## Workers and automation

Evidence collection runs as a job. Its view shows which sections were generated, which were skipped and why, and whether the resulting bundle reached the release decision.

## Accessibility and comfort

- Keyboard path through the checklist and probe dialog; focus returns to the originating row.
- Present, passing, missing, failing, supplied and skipped states use icon + text, never color alone.
- Gate ids are copyable and always paired with a plain name; counts use tabular figures.
- Reduced motion: no fill animation on the completeness meter; the settled counts appear directly.
- "Evidence bundle", "section", "collected", "supplied" and "complete" are explained in a tooltip on first use.
- At 360 px the nine-section checklist becomes a single column with no horizontal scroll; probe and restore controls are 44 px.
- Axe clean (no serious/critical) with the probe dialog open; each row's accessible name contains gate id, plain name and state, and "supplied" is a word, not only a badge colour.

## Player mental model and learnability

- **Prerequisites:** a bundle has named sections; complete means present and passing; a supplied file is not the same as collected evidence.
- **Likely misconception:** "All sections are present, so the bundle is complete." Passing matters too, and a supplied section may mask a missing one.
- **First success:** see one missing section actually block a release.
- **Teaching order:** sections -> present -> passing -> missing ids -> base merge -> release.
- **Safe practice:** the partial probe works on a copy; restore is one action.

## Usability risks

- **A base file masks a missing section** - prevention: every section carries a source label; recovery: remove the base and recollect.
- **Present but failing is read as complete** - prevention: separate present and passing columns; recovery: open the failing gate.
- **Completeness is computed but never consulted** - prevention: the wiring panel names the consumer; recovery: file a finding.
- **A skipped deterministic check counts as pass** - prevention: a distinct "skipped" state with its reason; recovery: file a finding.
- **The completeness percentage rounds up to 100 with one section failing** - prevention: counts read "7 of 9 present; 6 passing", never a percent alone; recovery: open the failing row.
- **A supplied section is silently preferred over a collected one** - prevention: the source label shows both and the assembly panel says which won; recovery: remove the base file and recollect.

## Emotional experience and pacing

- **Before:** skepticism - a bundle with eight of nine looks complete at a glance.
- **During:** diligence, with a clerk's satisfaction as each section is accounted for.
- **After:** confidence when completeness blocks; concern when the release ignored it.
- **Peak and ending:** the peak is a removed section stopping the release; the ending is a complete bundle or a filed finding.

## Juice and feedback moments

- **A section is present and passing** (level 1): the row settles with its source; reduced motion: instant settle; sound: none.
- **An incomplete bundle is blocked** (level 2): a calm amber card with the missing ids; reduced motion: static card; sound: one low note, opt-in.
- **A complete bundle is accepted at release** (level 3): a static stamp with the nine gate ids; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see all nine sections, or only the combined completeness verdict?
- Which sections can legitimately stay opt-in, and who supplies them?
- Should a base file ever be allowed to supply a section, or only to annotate?
- Is "all passing" too strict for a draft bundle that is not yet published?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The bundle lists all nine sections with present and passing states.
- [ ] An absent section stays absent and is never defaulted to pass.
- [ ] Completeness requires all nine present and passing.
- [ ] Removing one section through the base merge blocks the release.
- [ ] The release path consults completeness, or its absence is shown as a finding.
- [ ] A supplied section is labelled and cannot mask a missing one.
- [ ] A skipped check is shown as skipped, not as pass.
- [ ] No raw gate id appears without its plain name; no bundle path or JSON is shown on the surface.
- [ ] The summary reports present and passing separately, and a skipped check is never counted as pass.
- [ ] The removal probe targets exactly one id chosen from the checklist, is reversible, and the denial names the missing ids.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test assembles from a partial input and asserts absent sections stay absent.

## Core dependencies (out of scope)

- The validity evidence shape, assembly, automated collection and completeness helpers are validity authority.
- Gate evaluation treats an absent section as missing; the UI displays that result rather than inferring it.
- The release workflow consumes completeness; the UI shows whether it does and what it decided.
