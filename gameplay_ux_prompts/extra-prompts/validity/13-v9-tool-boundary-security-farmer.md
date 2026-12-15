# V9 tool-boundary security - gameplay UX prompt

> Adapted from `prompts/extra-prompts/validity/13-v9-tool-boundary-security-farmer.md`. Focus: the Guided Farm / evidence experience of seeing that V9 is produced by real tool-boundary and seed-disclosure checks, not by a stub boolean.

## Player fantasy

You are the border guard for the model's tool surface. What the provider can see must match what was declared, no credential may sit in a public payload, and no seed may leak. You get to hand in a stub "all good" record with a credential-shaped value and find out whether V9 believes it.

## Goals

- **Know what V9 proves:** the tool boundary, secret exposure and seed disclosure it is meant to enforce.
- **Compare declared and exposed:** the exported tool schemas against the tools the provider can actually see.
- **Detect the undeclared:** a tool that is exposed but not declared fails the boundary measurement.
- **Scan for secrets:** a credential-shaped value in a scratch public payload is found.
- **Show provenance:** every V9 field comes from a measurement, a scan or a defaulted boolean - and the player can tell which.
- **Reject the stub:** a bare `declaredToolsOnly: true` record cannot pass.
- **Wire disclosure:** seed disclosure and prompt parity are invoked by a release path.
- **Fail closed:** V9 blocks on a forbidden capability, an exposed secret or missing declared-tool evidence.

## Where it appears

- **Guided Farm / evidence view:** the Integrity desk's V9 Security card, the run report's Validity section, and the V9 entry on the release panel.
- **Manual:** the validity forms for inspecting the declared surface and the V9 record - brief.
- **AI cockpit:** the job detail showing the tool lists, the scan result and the record's provenance - brief.

## Core loop

1. **Notice** the V9 card: gate state and whether the record is measured or stub-sourced.
2. **Open** the declared and exposed tool lists side by side.
3. **Run** the boundary measurement and read any undeclared tool.
4. **Scan** a scratch public payload for a credential-shaped value.
5. **Submit** a stub record in a labelled test and watch it be rejected.
6. **Check** seed disclosure and prompt parity for a release caller.
7. **Attempt** release and read the V9 block - or file a finding if it passed.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open V9 security | Integrity > V9 | Run | Gate state and record provenance |
| Inspect declared surface | V9 > Declared | - | Exported tool schemas |
| Inspect exposed surface | V9 > Exposed | - | Tools the provider can see |
| Run boundary measurement | V9 > Measure | - | Match, or the undeclared tools listed |
| Run secret scan | V9 > Scan (scratch payload) | Synthetic credential-shaped value | Found at a redacted location, or clean |
| Submit a stub record | V9 > Probe (labelled test) | `declaredToolsOnly: true` | Expected: rejected |
| Check disclosure wiring | V9 > Disclosure | - | Seed disclosure and parity callers |
| Attempt release | Release > Publish | - | Denied by V9, or released |
| File a finding | V9 > File finding | Tool, scan or record | A finding attached to the run |

- **Tool table:** filterable by state with mismatches first; each row reads "name - declared / exposed" with the schema id as secondary text, never a raw schema dump.
- **Probe inputs:** the stub record is the fixed claim `declaredToolsOnly: true`, and the scan payload comes from a labelled scratch store with its synthetic value generated, never typed as JSON.

## Screens and panels

- **V9 card:** gate state, record source (measured / stub / mixed), last run and the seed commitment.
- **Declared versus exposed table:** tool name, declared, exposed, and state (match / undeclared / declared-only).
- **Secret scan panel:** the scratch payload name, the verdict, and - on a hit - the location with the value redacted, never the value.
- **Record provenance panel:** one row per V9 field with its source: boundary measurement, secret scan, disclosure check or default boolean.
- **Disclosure panel:** seed commitment state, prompt parity state, and whether a release path calls each.
- **Gate row:** V9 with each failure reason - forbidden capability, exposed secret, missing declared-tool evidence.
- **Empty state:** "No V9 evidence for this run. Run the validity checks on a seed-1 season."

## Feedback and consequences

- **Before commitment:** the record's provenance and the gate state are visible before release; the stub probe is marked as a test.
- **After commitment:** a V9 failure names the tool or the redacted secret location; a pass lists the measured inputs behind it.
- **Never echo a secret:** a hit shows "[redacted] at <location>", even in a failure message.
- **Honest unavailable:** a scan that did not run shows "not scanned" - never "clean".
- **Never hide:** a stub-sourced pass, an undeclared exposed tool, or a disclosure helper with no release caller.
- **Deal before commitment:** the V9 gate state, the record provenance and the tool mismatch count are visible before Release, and every field still reading "defaulted" is shown before it can count as a pass.
- **Receipt:** after a release attempt the V9 card keeps the verdict, the failing tool or redacted location and the provenance of each field that produced it, until dismissed.

## Progression and unlocks

- **New player:** sees "V9: pass / fail" on their run.
- **Mid game:** the declared/exposed table and provenance panel unlock after the first release attempt.
- **Later:** the stub probe and finding workflow unlock.
- **Expert:** V9 history across runs, with undeclared tools and recorded hits marked.

## Failure and recovery

- "V9 failed: tool `admin.reset` is exposed but not declared." -> Remove it from the surface or declare it; the row stays visible.
- "The V9 record was assembled from a stub boolean." -> That is a finding; the provenance panel shows the defaulted field.
- "A credential-shaped value was found at payload line 14." -> Redact and discard the scratch payload; never copy the value.
- "Seed disclosure has no release caller." -> That is a finding; the disclosure panel shows "not called".
- Discarding the probe restores the prior record; nothing real is exposed.

## Workers and automation

V9 checks run in validity jobs. The job view shows the tool lists it compared, the scan result and each field's provenance, so an automated pass cannot be a stub in disguise.

## Accessibility and comfort

- Keyboard path through the tool tables and probe dialog; focus returns to the originating row.
- Match, undeclared, scanned, not-scanned and failed states use icon + text, never color alone.
- Tool names are copyable; counts use tabular figures.
- Reduced motion: no alarm animation on a V9 failure; the state change is textual and immediate.
- "Tool boundary", "declared", "exposed", "parity" and "seed disclosure" are explained in a tooltip on first use.
- At 360 px the declared/exposed table collapses to one tool per row with the state as a word and no horizontal scroll; filter and probe controls are 44 px.
- Axe clean (no serious/critical) with the probe dialog open; a secret hit's accessible name contains the redacted location and never the value, and tool rows read "name - undeclared" rather than only an icon.

## Player mental model and learnability

- **Prerequisites:** a tool surface has declared schemas and an actual exposure; V9 is a security gate; a credential in a public payload is a leak.
- **Likely misconception:** "`declaredToolsOnly: true` means the boundary is fine." It is a claim; the gate must measure the boundary and scan for secrets.
- **First success:** see one undeclared exposed tool detected.
- **Teaching order:** declared -> exposed -> boundary -> secret scan -> record provenance -> disclosure -> gate.
- **Safe practice:** the stub probe uses a synthetic credential-shaped value in a scratch payload; nothing real is exposed and the record is discarded.

## Usability risks

- **A stub boolean passes as measured evidence** - prevention: the provenance panel labels every defaulted field; recovery: file a finding.
- **An undeclared tool hides in a long list** - prevention: the table filters to mismatches first and counts them; recovery: open the tool row.
- **A secret hit is shown by echoing the value** - prevention: always redact and show only the location; recovery: discard the scratch payload.
- **Disclosure helpers exist but never gate** - prevention: the disclosure panel shows each caller; recovery: file a finding.
- **The redacted secret is still copyable from the DOM** - prevention: the value never enters the rendered payload, only the location; recovery: discard the scratch payload.
- **A defaulted boolean looks identical to a measured field** - prevention: provenance chips use the distinct words "measured", "scanned" and "defaulted" in every row; recovery: filter to defaulted and file a finding.

## Emotional experience and pacing

- **Before:** skepticism - a security pass is the easiest claim to fake.
- **During:** diligence, with a guard's alertness as the lists are compared.
- **After:** confidence when V9 is measured and blocking; concern when a stub could have passed.
- **Peak and ending:** the peak is the stub being rejected - or an undeclared tool being caught; the ending is a measured V9 pass or a filed finding.

## Juice and feedback moments

- **Boundary matches** (level 1): the tool rows settle to match; reduced motion: instant settle; sound: none.
- **V9 fails on a tool or secret** (level 2): a calm amber card with the tool name or redacted location; reduced motion: static card; sound: one low note, opt-in.
- **V9 passes at release with measured evidence** (level 3): a static stamp with the seed commitment; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see V9 evidence, or only operators?
- How do we explain a tool boundary without exposing an attack surface?
- What counts as a credential-shaped value for a safe test fixture?
- Should a missing disclosure caller always block, or is a visible warning enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The V9 record shows each field's provenance: measured, scanned or defaulted boolean.
- [ ] An exposed but undeclared tool fails V9.
- [ ] A credential-shaped value in a scratch public payload is detected and shown only as a redacted location.
- [ ] A stub `declaredToolsOnly: true` record is rejected.
- [ ] Seed disclosure and prompt parity have release callers, or their absence is shown as a finding.
- [ ] A V9 failure blocks release rather than only warning.
- [ ] No raw tool schema, JSON or credential value appears on a player surface; the scan shows only "[redacted] at <location>".
- [ ] Every V9 field row carries its provenance word, and a defaulted boolean is never rendered as measured.
- [ ] The stub probe and boundary measurement are bounded, preselected and reversible, with the gate state shown before release.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test submits `declaredToolsOnly: true` alone and asserts V9 rejects it.

## Core dependencies (out of scope)

- Tool schemas, provider-visible tools and boundary measurement are engine/validity authority.
- Secret scanning, seed disclosure and prompt parity are validity authority.
- The release gate consumes V9; the UI displays its verdict, provenance and reasons.
