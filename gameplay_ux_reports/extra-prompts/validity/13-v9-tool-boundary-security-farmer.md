# V9 tool-boundary security - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/13-v9-tool-boundary-security-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the run report renders a V9 section with declared and exposed tool counts, undeclared tools, secret-scan state and provenance-labelled rows, fed by a live boundary measurement (`evidence-card.tsx:72-144`, `runs.ts:180-186`, `validity-summary.ts:286-453`), but the V9 verdict is hard-coded "not evaluated", the secret scan never runs, and there is no per-tool table, stub probe, scan action or disclosure-caller view.

## What the prompt asks for

- Know what V9 proves: the tool boundary, secret exposure and seed disclosure it is meant to enforce.
- Compare declared tool schemas against the tools the provider can actually see.
- Detect the undeclared: a tool exposed but not declared fails the boundary measurement.
- Scan for secrets: a credential-shaped value in a scratch public payload is found.
- Show provenance: every V9 field comes from a measurement, a scan or a defaulted boolean, and the player can tell which.
- Reject the stub: a bare `declaredToolsOnly: true` record cannot pass.
- Wire disclosure: seed disclosure and prompt parity are invoked by a release path.
- Fail closed: V9 blocks on a forbidden capability, an exposed secret or missing declared-tool evidence.
- Surfaces: the Integrity desk's V9 Security card, the run report's Validity section and the V9 entry on the release panel; brief Manual forms; brief AI job detail with tool lists, scan result and record provenance.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| V9 card with gate state and record provenance | no | no | partial | Five rows render in `V9SecuritySection`, including record provenance and the verdict (`evidence-card.tsx:72-144`), but the verdict is fixed by the route (`runs.ts:183-185`) |
| Declared versus exposed tool table | no | no | partial | Counts and one capped comma string of undeclared names only (`evidence-card.tsx:100-116`; `validity-summary.ts:273-284`) |
| Boundary measurement | no | no | partial | Measured live from the provider-visible registry versus the schema export (`runs.ts:181`; `capabilities.ts:302-322`) |
| Secret scan | no | no | partial | The row always reads "not scanned - never shown as clean" (`validity-summary.ts:310-321`; `evidence-card.tsx:117-124`) |
| Record provenance per field | no | no | partial | Rows carry a `source` string (`validity-summary.ts:286-453`), but `recordSource` is never supplied, so the provenance row is always unavailable (`validity-summary.ts:341-381`) |
| Stub record probe rejected | no | no | no | No probe; the gate accepts a clean supplied record when the live verifier is also clean (`gates.ts:1002-1026`) |
| Disclosure callers | no | no | partial | The row reports the commitment only; parity and callers are never supplied (`runs.ts:182`; `validity-summary.ts:383-405`) |
| V9 failure blocks release | no | no | no | The dashboard verdict is always `not-evaluated`; the CLI gate fails closed (`gates.ts:1002-1026`) |
| Redacted secret location | no | no | partial | The contract promises a count only (`protocol.ts:309-324`), but the scan returns matched values, not locations (`capabilities.ts:131-141`) |
| Receipt of the attempt | no | no | no | No receipt surface |
| File a finding from a tool, scan or record | partial | no | no | The Integrity desk findings card is generic (`integrity-desk.tsx:1154-1225`) with no V9 input |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The route hard-codes `gateState: 'not-evaluated'` and its detail (`runs.ts:183-185`), so the V9 card can never show pass or fail even when the live boundary is clean.
- The secret scan is never supplied: `secretScan` is always undefined, so the row is permanently `not-scanned` (`validity-summary.ts:310-321`; `runs.ts:180-186`).
- `recordSource` is never supplied, so the provenance row always reads unavailable - the exact stub ambiguity the prompt targets (`validity-summary.ts:341-381`).
- `parityPublished` and `releaseCallers` are never supplied, so the disclosure row can only report the commitment (`validity-summary.ts:383-405`).
- The boundary is measured from the current build's registry (`capabilities.ts:302-322`), not from the run's recorded tool surface; the card does not say "current build" beside the numbers, so an old run can inherit today's clean boundary.
- No per-tool table: only counts and a twelve-name cap (`validity-summary.ts:273-284`), and declared-only tools are shown inside the same detail sentence.
- The secret scan returns the matched secret values, not locations (`capabilities.ts:131-141`), and the V9 gate's own evidence string joins those values: `secrets=${security.exposedSecrets.join(',') || 'none'}` (`gates.ts:1023`). A secret can therefore be echoed into release evidence, against the prompt's "never echo a secret".
- A stub record can pass: `evaluateSecurity` checks the supplied record for cleanliness and the recomputed record for cleanliness, but never checks that the supplied fields came from a measurement or match it (`gates.ts:1002-1026`; `SecurityGateEvidence` at `gates.ts:218-222` carries no provenance).
- No probe, no scratch payload, no scan action, no disclosure caller list and no receipt.
- The V9 section lives only on the Runs report tab (`evidence-card.tsx:786-788`); the Integrity desk has no V9 card (`integrity-desk.tsx:1227-1398`), and the in-game Security desk is farm alarms and patrols, not the tool surface (`security-desk.tsx:754+`).
- The release evidence entry says V9 is not stored with the run (`release-evidence.ts:76-82`), which is honest but is the whole V9 experience in the release panel.

## Proposed UX

Keep the existing V9 section and restructure it into one card with three layers.

- **Header strip:** a verdict chip with three honest states - `measured pass`, `fail`, `not evaluated` - and a provenance chip for the record itself: `record: measured`, `record: stub`, `record: mixed` or `record: not stored`. The two chips are separate, so a clean boundary never implies a measured record.
- **Boundary strip:** four chips - `Declared 34`, `Exposed 34`, `Undeclared 0`, `Declared-only 0` - each with a state word, plus a line "measured against this build's tool registry" when the measurement is live rather than recorded with the run. Opening it shows the per-tool table: plain tool name first, schema id secondary, and a `match` / `undeclared` / `declared-only` word per row, mismatches filtered first with their count.
- **Scan row:** "Not scanned - no public payload was scanned in this run", with a `Scan scratch payload` action that uses a labelled synthetic payload and a generated credential-shaped value. On a hit the row shows `[redacted] at <location>` and the value never enters the DOM.
- **Provenance table:** one row per V9 field with a word chip - `measured`, `scanned`, `defaulted`, `not stored` - and a filter to `defaulted`.
- **Disclosure row:** seed commitment `recorded (digest only)`, prompt parity `published` / `not published`, and every release caller or the word `not called`.
- **Stub probe card** (labelled test): the fixed claim `declaredToolsOnly: true`, the expectation "rejected", and the observed verdict beside it. Discarding the probe restores the prior record.
- **Release V9 entry:** the gate row carries the verdict, the failing tool or redacted location, and the provenance of each field that produced it; a failure is a block, not a warning.
- **Receipt:** after a release attempt the card keeps the verdict, the failing tool or redacted location and the provenance, until dismissed.
- **Empty state:** "No V9 evidence for this run. Run the validity checks on a seed-1 season."

Primary flow: Runs -> finished run -> Report -> V9 security -> read the verdict and provenance chips -> open the tool table -> run the scratch scan -> submit the stub probe -> read the rejection -> check disclosure callers -> attempt release -> read the V9 entry.

## Data and server needs

- Extend `ValiditySecurityView` (`protocol.ts:314-324`) with the per-tool rows, `recordSource`, per-field provenance, a scan result carrying a redacted location, disclosure callers, and a gate state sourced from the stored release report rather than a constant.
- Feed the route from the stored release report; today it hard-codes the verdict (`runs.ts:183-185`) and supplies no scan or provenance.
- Run the secret scan with real secret values and public payloads (`capabilities.ts:324-375`), and return locations only - `secretExposureScan` must stop returning matched values (`capabilities.ts:131-141`).
- Stop joining exposed secret values into gate evidence (`gates.ts:1023`); the report must carry a count and a redacted location.
- Record V9 field provenance on `SecurityGateEvidence` (`gates.ts:218-222`) so `evaluateSecurity` can reject a stub that merely happens to agree with a clean live registry (`gates.ts:1002-1026`).
- Wire seed disclosure and prompt parity callers (`disclosure.ts:135-161`) into a release path and expose the caller list.

## Accessibility

- Keyboard path through the tool table, scan action and probe dialog; focus returns to the originating row on close.
- Match, undeclared, declared-only, scanned, not-scanned and failed states use icon plus text, never colour alone.
- Tool names are copyable; counts use tabular figures.
- Reduced motion: no alarm animation on a V9 failure; the state change is textual and immediate.
- Tooltips on first use for "tool boundary", "declared", "exposed", "parity" and "seed disclosure".
- At 360 px the declared/exposed table collapses to one tool per row with the state as a word and no horizontal scroll; filter and probe controls are 44 px.
- Axe clean with the probe open; a secret hit's accessible name contains the redacted location and never the value, and tool rows read "name - undeclared" rather than only an icon.

## Player mental model and learnability

- **Prerequisites:** a tool surface has declared schemas and an actual exposure; V9 is a security gate; a credential in a public payload is a leak.
- **Likely misconception:** "`declaredToolsOnly: true` means the boundary is fine." It is a claim; the gate must measure the boundary, scan for secrets and show where each field came from.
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
- **During:** diligence with a guard's alertness as the lists are compared.
- **After:** confidence when V9 is measured and blocking; concern when a stub could have passed.
- **Peak and ending:** the peak is the stub being rejected - or an undeclared tool being caught; the ending is a measured V9 pass or a filed finding.

## Juice and feedback moments

- **Boundary matches** (level 1): the tool rows settle to match; reduced motion: instant settle; sound: none.
- **V9 fails on a tool or secret** (level 2): a calm amber card with the tool name or redacted location; reduced motion: static card; sound: one low note, opt-in.
- **V9 passes at release with measured evidence** (level 3 at a milestone; level 1 in the evidence view): a static stamp with the seed commitment; reduced motion: same; sound: quiet completion, opt-in.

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
- [ ] A stub `declaredToolsOnly: true` record is rejected even when the live boundary is clean.
- [ ] Seed disclosure and prompt parity have release callers, or their absence is shown as a finding.
- [ ] A V9 failure blocks release rather than only warning.
- [ ] No raw tool schema, JSON or credential value appears on a player surface; the scan shows only "[redacted] at <location>".
- [ ] Every V9 field row carries its provenance word, and a defaulted boolean is never rendered as measured.
- [ ] The stub probe and boundary measurement are bounded, preselected and reversible, with the gate state shown before release.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test submits `declaredToolsOnly: true` alone and asserts V9 rejects it.

## Core dependencies (out of scope)

- Tool schemas, provider-visible tools and boundary measurement are engine/validity authority (`capabilities.ts:283-375`).
- Secret scanning, seed disclosure and prompt parity are validity authority (`capabilities.ts:131-141`; `disclosure.ts:135-161`).
- The V9 evidence record shape that would carry field provenance is validity authority (`gates.ts:218-222`); the release gate consumes V9 and the UI displays its verdict, provenance and reasons.
