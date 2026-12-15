# Catalog provenance register - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/09-catalog-provenance-register-farmer.md`. Focus: the Guided Farm / evidence experience of seeing that every catalog constant in a published run is sourced or explicitly provisional, and that an untagged price cannot slip through.

## Player fantasy

You are the catalog's fact-checker. Every price and realism constant behind a published run should have a source tag or be listed as provisional - and the bundle hash should bind exactly what the run used. You get to slip in one untagged price and watch whether the registers catch it or the run shrugs.

## Goals

- **Know the rule:** which constants require a source tag or a provisional entry.
- **Build canonically:** a catalog bundle with a canonical hash for a seed-1 season.
- **Reject untagged:** the source register fails on a constant with no source.
- **Enumerate provisional:** provisional coverage is complete, and incompleteness fails rather than passes.
- **Bind the hash:** the bundle hash covers the tagged constants the run actually uses.
- **Probe untagged:** an injected untagged price constant is blocked from the run.
- **Reject publication:** the untagged constant cannot reach a published run.
- **Know if registers gate:** an advisory register is labelled, not shown as a pass.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's Catalog provenance card, the run report's Catalog section, and the catalog gate row on the release panel.
- **Manual:** the validity forms for inspecting a constant and its register entry - brief.
- **AI cockpit:** the job detail showing the bundle hash, tag counts and register results - brief.

## Core loop

1. **Notice** the Catalog card: bundle hash, and how many constants are sourced, provisional or untagged.
2. **Open** a constant and read its value, unit, domain and tag.
3. **Build** the bundle and see the canonical hash.
4. **Check** the source register and the provisional coverage, with missing entries listed.
5. **Probe** by injecting one untagged price constant in a labelled test.
6. **Attempt** publication and read the rejection naming the constant.
7. **Remove** the probe, rebuild, and file a finding if anything untagged ever reached a run.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open catalog provenance | Integrity > Catalog | Run | Bundle hash and tag counts |
| Inspect a constant | Constant row | Constant id | Value, unit, domain, tag and register entry |
| Build the bundle | Catalog > Build | Season catalog | A bundle with its canonical hash |
| Check source register | Catalog > Check sources | - | Pass, or the untagged constants listed |
| Check provisional coverage | Catalog > Check provisional | - | Pass, or the missing entries listed |
| Inject an untagged constant | Catalog > Probe (labelled test) | Price constant | A marked untagged constant used by the test run |
| Attempt publication | Release > Publish | - | Rejected with the constant, or released |
| Remove the probe | Probe banner > Remove | - | The constant is gone; the bundle rebuilds |
| File a finding | Catalog > File finding | Constant or probe | A finding attached to the run |

- **Constant picker:** lists constants by plain name and current value with the id as secondary text; the tag control is a select defaulted to the constant's existing register entry, never a blank "provisional".
- **Bounded values:** the probe price is bounded by the constant's domain, shows its unit beside the field, and is prefilled from the constant under inspection rather than an id typed by hand.

## Screens and panels

- **Catalog bundle card:** bundle id, canonical hash, constant count and the sourced / provisional / untagged split.
- **Constant table:** constant id, value with unit, domain, tag (source / provisional / untagged) and the register entry that covers it.
- **Source register panel:** the register state and every used constant it does not cover, by id.
- **Provisional coverage panel:** the enumerated provisional constants and any used constant missing from the enumeration.
- **Untagged probe card:** the injected price constant, where it enters the run, the expectation ("blocked"), and what a pass would mean ("a finding").
- **Publication attempt panel:** the rejection with the constant id and the reason, or the released bundle reference.
- **Empty state:** "No catalog bundle for this run. Build one from a seed-1 season to inspect its provenance."

## Feedback and consequences

- **Before commitment:** untagged counts and missing coverage are visible before a build; the probe is marked as a test.
- **After commitment:** a rejection names the constant and the register that failed; a pass shows the tag split and the hash.
- **No default tag:** a constant with no tag reads "untagged" - never "provisional by default".
- **Honest unavailable:** if a constant's source cannot be resolved, the row says "source unavailable" with the reason, not a guessed citation.
- **Never hide:** an untagged constant, an incomplete provisional enumeration, or a hash that does not change when a used constant changes.
- **Deal before commitment:** Build and Publish sit under one summary line - bundle hash, sourced / provisional / untagged counts and the verdict the attempt would produce - so no count appears for the first time in a rejection.
- **Receipt:** after a build or publication attempt the Catalog card keeps the hash, the tag split and the register verdict that decided it, until dismissed; the receipt repeats the pre-build numbers in the same order so they can be compared line by line.

## Progression and unlocks

- **New player:** sees "catalog: tagged / untagged" on their run.
- **Mid game:** the constant table and register panels unlock after the first completed season.
- **Later:** the untagged probe and finding workflow unlock.
- **Expert:** two bundles can be diffed by hash and by constant.

## Failure and recovery

- "Constant `price.egg` is untagged and would enter this run." -> Tag it or remove it; the row stays visible.
- "Provisional coverage is incomplete: 3 used constants are not enumerated." -> Add them to the register or replace them.
- "The bundle hash did not change when a used constant changed." -> That is a finding; the hash and the constant are shown together.
- "An untagged constant reached a published run." -> That is a finding, not a retry.
- Removing the probe restores the exact prior bundle; no published artifact is edited.

## Workers and automation

Bundle building may run as a job. The job view shows the hash it produced and each register result, so an automated build cannot quietly skip the source check.

## Accessibility and comfort

- Keyboard path through the constant table and probe dialog; focus returns to the originating row.
- Source, provisional and untagged states use icon + text, never color alone.
- Values carry units and tabular figures; constant ids and hashes are copyable.
- Reduced motion: no count-up on tag counts; the settled numbers appear directly.
- "Source register", "provisional", "bundle hash" and "untagged" are explained in a tooltip on first use.
- At 360 px the constant table becomes one card per constant - id, value with unit, tag - with no horizontal scroll; tag, register and probe controls are at least 44 px.
- Axe clean (no serious/critical) with the probe dialog open; each control's accessible name matches its visible label ("Remove probe" is not announced as "Delete"), and "untagged" is a word, not only a colour.

## Player mental model and learnability

- **Prerequisites:** catalog constants drive the simulation; a source tag says where a value came from; provisional means known-not-final but still listed.
- **Likely misconception:** "Untagged constants only matter to developers." A published run's numbers depend on them, so the player is affected too.
- **First success:** open one constant, see its tag, then watch an untagged price be blocked.
- **Teaching order:** constant -> tag -> register -> coverage -> hash -> probe.
- **Safe practice:** the probe is labelled, reversible, and cannot publish anything.

## Usability risks

- **A default tag hides an untagged constant** - prevention: an explicit "untagged" state with no default; recovery: tag or remove it.
- **Provisional coverage looks complete because only listed entries are checked** - prevention: compare the register against the used constants and list the difference; recovery: file a finding.
- **The bundle hash is cosmetic** - prevention: show the hash beside the constants it binds and test a change; recovery: file a finding.
- **An untagged probe leaks into a published run** - prevention: publication is blocked and the constant is named; recovery: remove the constant and rebuild.
- **The probe dialog defaults to the first catalog constant instead of the one being inspected** - prevention: it opens preselected to the current constant with its value and unit shown; recovery: change the picker - the probe banner always names the injected constant.
- **An untagged row disappears behind a filter and reads as zero** - prevention: the untagged filter is on by default with its count shown beside it; recovery: clear the filter and the row returns.

## Emotional experience and pacing

- **Before:** skepticism - a catalog bundle is a pile of numbers wearing a hash.
- **During:** diligence, with a satisfying paper-trail pull as each constant finds its tag.
- **After:** confidence when every constant is covered; concern when one is untagged.
- **Peak and ending:** the peak is the untagged price being blocked at publication; the ending is a clean bundle or a filed finding.

## Juice and feedback moments

- **A constant is tagged** (level 1): the row settles with its register entry; reduced motion: instant settle; sound: none.
- **An untagged constant is blocked** (level 2): a calm amber card with the constant id and the failing register; reduced motion: static card; sound: one low note, opt-in.
- **The bundle is published** (level 3): a static stamp with the bundle hash; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see catalog provenance, or only operators and researchers?
- What counts as an acceptable source for a realism constant?
- When is a provisional constant acceptable, and when must it be sourced?
- Should an untagged constant be a hard block or a warning with a visible count?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every used constant shows source, provisional or untagged explicitly.
- [ ] An untagged constant cannot reach a run or a published run.
- [ ] Incomplete provisional coverage fails and names the missing constants.
- [ ] The bundle hash changes when a used tagged constant changes.
- [ ] An advisory register is labelled and never shown as a passing gate.
- [ ] No raw constant id, hash or JSON appears alone on a player surface; each is paired with a plain name, a unit and a copy action.
- [ ] Every constant value is bounded by its domain, unit-labelled, and the tag control defaults to the existing register entry rather than a blank.
- [ ] The bundle hash and tag split are visible before Build and Publish, and the receipt repeats them unchanged after.
- [ ] The probe is keyboard reachable, closes with Escape, returns focus to the constant row, and is axe clean at 360 px with 44 px targets.
- [ ] A test injects an untagged price constant and fails if it reaches a run or a published bundle.

## Core dependencies (out of scope)

- The source and provisional registers, and their assertions, are catalog authority.
- Catalog bundle hashing is loader authority; the UI displays the hash rather than recomputing it.
- Publication consumes the register verdict; the UI shows it and the constants it names.
