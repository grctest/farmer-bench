# Fairness-knob pinning - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/02-fairness-knob-pinning-farmer.md`. Focus: the Guided Farm / evidence experience of proving that every knob which changes what a model observes is pinned in the fairness record.

## Player fantasy

You are the referee before the match: two models are about to be compared, and you get to prove they saw the same world. Every price, rule, catalog entry and calibration value that reaches a model's observation should be pinned to an exact value you can inspect - and you get to catch the one knob that slipped through.

## Goals

- **See the whole knob surface:** every knob that changes an observation in a seed-1 season - prices, rules, catalog and calibration - in one inventory.
- **Match knobs to evidence:** each observing knob has a pinned value in the fairness record, or an honest "unpinned" state.
- **Make coverage countable:** "18 observing knobs: 16 pinned, 2 unpinned" rather than a prose claim.
- **Prove fail-closed:** drop one evidence section in a labelled probe and watch publication be denied, not merely warned.
- **Read exact values:** the pinned value is the engine's value, copyable, with its unit and source - never a rounded UI estimate.
- **Leave a trail:** a restored record passes again, and any gap becomes a finding attached to the run.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Fairness card, the run report's Fairness evidence section, and the fairness gate row on the release panel.
- **Manual:** the validity forms for reading a fairness record and re-running the coverage check - brief.
- **AI cockpit:** the job detail's observation-knob list and evidence-record state - brief.

## Core loop

1. **Notice** the Fairness card: a coverage count, the pinned/unpinned split and any advisory badge.
2. **Choose** a knob row to inspect what it changes and which observation field it feeds.
3. **Compare** its pinned value against the evidence section that claims to cover it.
4. **Run** the coverage check across the full inventory, not just the visible rows.
5. **Probe** by dropping one section in a clearly labelled test.
6. **Attempt** publication and read the denial with the missing section named.
7. **Restore** the section, re-run coverage, and publish - or file the gap as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open fairness record | Integrity > Fairness | Run | Coverage summary and knob table |
| Filter the inventory | Fairness table | Knob family (prices, rules, catalog, calibration), state | Rows narrowed without hiding the total |
| Inspect a knob | Knob row | Knob id | What it changes, observation field, pinned value, evidence section |
| Run coverage check | Fairness > Check coverage | - | Per-knob match result and a countable summary |
| Drop one section | Fairness > Probe (labelled test) | Evidence section | A simulated missing section, with a persistent probe banner |
| Attempt publication | Release > Publish | - | Denied with the missing section, or published |
| Restore the section | Probe banner > Restore | - | Record back to its real state; coverage re-evaluates |
| Copy the pinned value | Knob drawer | - | Exact value and section id on the clipboard |

- **Control notes:** the family filter is a set of chips with counts, and the knob drawer copies the exact value with its section id; the probe is a separate labelled control from Publish.
- **Bounds and defaults:** the pinned value shows at full engine precision with its unit, the filter defaults to all families, and the coverage check always runs over the full inventory, not just visible rows.

## Screens and panels

- **Fairness coverage table:** knob id, family, what it changes, observation field, pinned value (or "unavailable"), evidence section, and state (pinned / unpinned / not applicable / advisory).
- **Knob drawer:** the exact value with units, where it enters the observation, the evidence section that pins it, and the run that produced it.
- **Coverage summary:** the total, the pinned count and the unpinned ids listed in full - never just a percentage.
- **Probe banner:** persists across the desk while a section is dropped: "Test probe active: section 'calibration' removed. Publication will be denied."
- **Evidence record viewer:** key/value rows for every pinned knob, copyable, with the record's own hash and creation run.
- **Denial banner:** "Publication blocked: fairness evidence is missing 'calibration' and 2 knobs are unpinned." with links to each row.
- **Empty state:** "No fairness record for this run. Finish a seed-1 season to assemble one."

## Feedback and consequences

- **Before commitment:** the coverage summary and any unpinned ids are visible before a publish attempt; the probe states that it is a test.
- **After commitment:** a denial names the missing section and unpinned knobs; a pass shows the fairness record reference next to the release seal.
- **Advisory is not green:** an advisory fairness record is labelled "advisory - does not gate" with an icon, never a passing check.
- **Honest unavailable:** if the engine does not expose a knob's value, the row says "unavailable from this run" with the reason - never a blank or a UI guess.
- **Never hide:** a knob with no evidence section, a section with no knob, or a record that is advisory rather than enforced.
- **Deal before commitment:** the unpinned ids and any advisory badge are listed above Publish before the attempt.
- **Receipt in place:** the coverage check keeps "18 observing knobs: 16 pinned, 2 unpinned (K-14, K-31)" with per-row results, and the attempt keeps its denial or the fairness record reference beside the seal.

## Progression and unlocks

- **New player:** sees only "fairness evidence: present / missing" on their run.
- **Mid game:** the coverage table and knob drawer unlock after the first completed seed-1 season.
- **Later:** the labelled probe and finding workflow unlock once a release attempt has been made.
- **Expert:** two fairness records can be compared side by side, knob by knob.

## Failure and recovery

- "Publication is blocked: fairness section 'calibration' is missing." -> Open the coverage table; the affected rows are highlighted.
- "Knob K-14 changes the observation but has no pinned value." -> Re-run the season or file a finding; the row stays visible.
- "This record is advisory; it does not gate publication." -> That is a finding, not a retry; attach it to the run.
- "The probe is still active." -> Restore from the banner; the record returns to its real state.
- Every denial keeps the run, its evidence and the probe history intact.

## Workers and automation

The season itself may be automated, but evidence assembly is an operator action. If a job assembles the fairness record, its view shows the seed, the knob count and whether the record was advisory - and a human still decides to publish.

## Accessibility and comfort

- Keyboard path through the coverage table, knob drawer and probe dialog; focus returns to the originating row on close.
- Pinned, unpinned, advisory and probe states are icon + text, never color alone.
- Knob ids, hashes and values use tabular figures and are copyable; long hashes wrap visually but copy in full.
- Reduced motion: no count-up on the coverage summary; the final numbers appear directly.
- "Knob", "pinned", "advisory" and "coverage" are explained in a tooltip on first use.
- 360 px: the coverage table becomes a list of knob cards; long hashes wrap visually and still copy in full.
- Axe: the probe banner is a live region that persists, and focus returns to the originating knob row when the drawer closes.

## Player mental model and learnability

- **Prerequisites:** a model sees an observation built from world state; two models can only be compared fairly if they saw the same knob values.
- **Likely misconception:** "The fairness section exists, so fairness is proven." A section can be prose or partial; coverage must compare the knob inventory against pinned values.
- **First success:** open one knob, see its exact value, and follow it to the evidence section that pins it.
- **Teaching order:** what a knob is -> the inventory -> a pinned value -> coverage -> fail-closed probe.
- **Safe practice:** the probe is a labelled test on a practice run; restore is one action and nothing real is published.

## Usability risks

- **A green "fairness: pass" hides unpinned knobs** - prevention: the summary always expands to rows and lists unpinned ids; recovery: the denial links each missing section.
- **An advisory record is read as an enforced gate** - prevention: "advisory - does not gate" label with an icon on every surface; recovery: file a finding against the record.
- **A rounded UI value is mistaken for the pinned value** - prevention: show the exact engine value with units and source, and mark estimates; recovery: copy from the evidence record.
- **A probe is left active and mistaken for a real failure** - prevention: a persistent probe banner and a distinct probe state on affected rows; recovery: restore in one action.
- **A disabled Check-coverage button with no reason** - prevention: it runs over the full inventory even while a filter is active, and its label says so; recovery: the summary lists the unpinned ids.
- **A rounded value read as the pinned value** - prevention: exact digits, unit and source sit in the row; recovery: copy from the evidence record.

## Emotional experience and pacing

- **Before:** healthy skepticism - the fairness badge is a claim until you open it.
- **During:** diligence, with the satisfaction of watching the pinned count climb as you match knobs.
- **After:** confidence if coverage is complete; focused concern and a clear finding if not.
- **Peak and ending:** the peak is the denied publication proving the gate is real; the ending is a restored, fully pinned record or a filed finding.

## Juice and feedback moments

- **A knob row pins** (level 1): the row settles with its exact value and section id; reduced motion: instant settle; sound: none.
- **Coverage gap or denied publication** (level 2): a calm amber card listing the unpinned ids; reduced motion: static card; sound: one low note, opt-in.
- **Fairness record complete and released** (level 3): a static seal with the record reference; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should a student ever see the knob inventory, or is it operator-only?
- When a system is off for a season, is its knob "not applicable" or "unpinned" - and who decides?
- How should very long pinned values (hashes, decimal prices) be shown without losing exactness?
- Can an advisory fairness record ever publish, and if so, what warning must accompany the score?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The coverage table lists every observing knob with its exact pinned value or an honest unavailable state.
- [ ] An unpinned knob visibly blocks publication and the denial names the missing section.
- [ ] An advisory fairness record is labelled as advisory and never rendered as a passing gate.
- [ ] The labelled probe can be restored in one action and the restored state is visible.
- [ ] No fairness value shown in the UI is computed by the UI; every value comes from the engine's evidence record.
- [ ] Knob rows lead with what the knob changes; knob ids live in the drawer, not the row label.
- [ ] The coverage summary is countable and lists every unpinned id, never just a percentage.
- [ ] An advisory record is labelled "advisory - does not gate" on every surface it appears.
- [ ] The probe banner persists until restored, and one action restores the real state visibly.
- [ ] At 360 px no horizontal overflow, and axe is clean with the probe active and the denial shown.

## Core dependencies (out of scope)

- The `FairnessModelEvidence` record shape and the set of knobs it pins are validity/engine authority.
- Observation construction decides which knobs affect what a model sees; the UI displays that mapping rather than inferring it.
- Fail-closed enforcement of a missing evidence section happens in the publication gate; the UI displays the verdict and its reasons.
