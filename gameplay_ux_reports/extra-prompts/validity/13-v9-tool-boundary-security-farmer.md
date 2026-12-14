# V9 tool-boundary security - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/13-v9-tool-boundary-security-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the live tool boundary is measured and a five-row V9 section now renders in the run report with honest unavailable states, but the secret scan, record provenance, disclosure callers and gate verdict are never populated, and the per-tool table, stub probe and finding workflow do not exist.

## What the prompt asks for

- Know what V9 proves: the tool boundary, secret exposure and seed disclosure it enforces.
- Compare the declared (exported schema) surface with the exposed (provider-visible) surface, and fail an exposed-but-undeclared tool.
- Inspect the tool lists, run the measurement and read any undeclared tool.
- Scan a scratch public payload for a synthetic credential-shaped value and see only a redacted location.
- Show each V9 field's provenance - boundary measurement, secret scan, disclosure check or defaulted boolean - and reject a bare `declaredToolsOnly: true` stub.
- Show seed disclosure and prompt parity, and whether a release path calls each.
- Fail closed on a forbidden capability, an exposed secret or missing declared-tool evidence, and read the V9 block at release.
- File a finding when a stub passed, a tool is undeclared or a disclosure helper has no caller.
- Never echo a secret, never show a scan that did not run as clean, and provide an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| V9 card: gate state, record source, seed commitment | no | no | partial | `V9SecuritySection` shows a verdict badge and five rows in the run report (`evidence-card.tsx:67-139`, rendered at `:474-476`); no record source or commitment digest is rendered |
| Integrity desk V9 security card | no | no | no | The Integrity desk's five chains are storage, collateral, futures margin, insurance and manure (`integrity-desk.tsx:63-91`); the office's separate "Security" desk is farm controls and alarms (`office-dialog.tsx:198-203`) |
| Declared versus exposed per-tool table | no | no | partial | Counts and undeclared names only (`evidence-card.tsx:95-120`); the view carries counts plus capped name lists (`protocol.ts:275-285`) |
| Exported tool schemas inspectable | no | no | no | `measureLiveToolBoundary` returns tool names only, deliberately no schema bodies (`capabilities.ts:298-317`) |
| Undeclared exposed tool fails the boundary | no | no | partial | `measureToolBoundary` returns `undeclared` and `declaredToolsOnly: false` (`capabilities.ts:283-296`); the row turns `fail` (`validity-summary.ts:294-300`) but the V9 verdict stays not-evaluated |
| Run boundary measurement on demand | no | no | partial | It runs automatically on every report request (`runs.ts:180-181`); there is no Measure control or per-run result |
| Secret scan of a scratch payload, redacted location | no | no | no | `secretScanRow` can only render not-scanned (`validity-summary.ts:305-317`) because no scan result is stored; the engine scan returns values, not locations (`capabilities.ts:131-143`) |
| Record provenance per field | no | no | partial | `provenanceRecordRow` exists (`validity-summary.ts:336-376`) but `recordSource` is never supplied (`runs.ts:180-186`), so it always reads unavailable |
| Stub `declaredToolsOnly: true` rejected | no | no | no | Server logic fails a stub without a recomputing verifier (`gates.ts:930-953`), but there is no probe control, labelled test or discard path |
| Disclosure and parity callers shown | no | no | partial | `disclosureRow` exists (`validity-summary.ts:378-400`); only `commitmentRecorded` is supplied (`runs.ts:182`), so parity and callers stay "not published" |
| Gate row with grouped failure reasons | no | no | partial | The release ladder has a V9 row (`validity-summary.ts:478-496`, label at `:79`) that is always not-evaluated with one detail string |
| V9 failure blocks release | no | no | partial | `buildValidityRelease` blocks on any non-pass gate (`validity-summary.ts:509-516`), but no release report is stored, so every gate is not-evaluated and the reason is generic (`:517-525`) |
| Honest "not scanned", never clean | no | no | yes | `secretScan: 'not-scanned'` with "never shown as clean" (`validity-summary.ts:308-317`; `evidence-card.tsx:112-119`) |
| Secret hit never echoed | no | no | partial | The UI hit path is count-only (`evidence-card.tsx:116-118`; `validity-summary.ts:318-326`) but unreachable; engine evidence still joins values (`gates.ts:951`; `capabilities.ts:263-265`) |
| Finding workflow | no | no | no | No V9 finding action exists; the only inbox projection is `InboxEntryView` (`protocol.ts:3076`) with no route that writes a validity finding |
| Empty state | no | no | partial | An absent boundary yields an "unavailable" row with a CLI pointer (`validity-summary.ts:284-292`), not the prompt's "No V9 evidence for this run" copy |

Legend: yes = the surface does what the row asks; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- The V9 card lives only in the Report card of the Run detail summary tab (`RunDetail.tsx:585-623`); the Release panel renders `release.gates` and `release.summary.rows` but never `release.summary.security` (`release-panel.tsx:176-246`), so it is absent where release is committed.
- Declared and exposed tool names are never listed, only counts (`evidence-card.tsx:96-103`); `missingTools` is projected (`protocol.ts:280`) but not rendered, and undeclared names are capped at twelve (`validity-summary.ts:269,440-442`).
- The boundary is the live registry, not the run's surface: `runs.ts:181` measures on every request and the row itself says "live registry" (`validity-summary.ts:301`), so an old run silently shows today's tool surface.
- The secret scan can never leave not-scanned: `runs.ts:180-186` supplies no `secretScan`, no route stores one, and the hit branch (`validity-summary.ts:318-326`) is dead.
- Record provenance can never leave unavailable: `recordSource` is never supplied (`runs.ts:180-186`), so `provenanceRecordRow` always falls to `validity-summary.ts:368-375`; its stub and mixed branches are tested but unfeedable.
- Disclosure can never leave not-evaluated: only `commitmentRecorded` is passed (`runs.ts:182`); `parityPublished` and `releaseCallers` are never projected, and the commitment is shown as recorded/not recorded rather than as the digest (`validity-summary.ts:397`).
- The verdict is hard-coded not-evaluated (`runs.ts:183-185`), so the V9 ladder row (`validity-summary.ts:480-487`) and the "not in this run record" entry (`release-evidence.ts:76-82`) are static.
- No stub probe, discard, scan payload panel or finding action exists in the dashboard.
- The five rows carry one free-text `source` each (`protocol.ts:256-268`), not a structured per-field provenance or a grouped gate reason.
- The section has no per-tool copy control: names render with `break-all` only (`evidence-card.tsx:104-111`).

## Proposed UX

- **Where:** one `V9SecuritySection` under Integrity > Security (a new tab beside the five chains) and the same component under Run detail > Report > Validity; the Release panel gets a compact V9 block above the gate ladder.
- **Card header:** verdict chip (V9 pass / V9 fail / V9 not evaluated), record-source chip (Measured / Stub / Mixed), last run time, and the seed commitment digest with "the seed itself is never shown".
- **Declared versus exposed table:** columns Tool, Declared, Exposed, State (Match / Undeclared / Declared only), filters to mismatches first with a mismatch count, a copy button per tool name, and an expand for the twelve-name cap.
- **Measure control:** a `Measure` button on the card; the result settles into the table with a source chip that says "live registry" or "run record", so the player can tell which surface was measured.
- **Secret scan panel:** scratch payload picker, `Run scan`, verdict (Hit / Clean / Not scanned), and on a hit "[redacted] at payload line 14"; `Discard payload` clears it. The panel explains why the value is never printed.
- **Record provenance panel:** one row per field (`declaredToolsOnly`, `forbiddenCapabilities`, `exposedSecrets`, disclosure, parity) with a source chip (Boundary measurement / Secret scan / Disclosure check / Defaulted boolean); a defaulted row is amber and says "a default, not a measurement".
- **Disclosure panel:** commitment digest, prompt parity state, and each caller as "release: called" or "not called" in amber.
- **Stub probe card:** submits `{ declaredToolsOnly: true }` in a labelled test, states "expected: rejected", and if it passes says "that is a finding" with a Discard.
- **Gate row:** V9 with grouped reasons - forbidden capability, exposed secret, missing declared-tool evidence - each linking to the panel that produced it.
- **Finding action:** a dialog with the tool, scan or record as the subject, posting an inbox entry that names the tool or redacted location and never a secret or seed.
- **Empty state:** "No V9 evidence for this run. Run the validity checks on a seed-1 season."
- **Primary flow:** (1) notice the verdict and record-source chips; (2) open the declared/exposed table; (3) measure and read the undeclared row; (4) scan a scratch payload; (5) submit the stub and see it rejected; (6) read the disclosure callers; (7) attempt release and read the V9 block - or file a finding if it passed.
- **Manual and cockpit:** Manual keeps a one-line V9 readout in the run form; the Job detail shows the compared tool lists, the scan verdict and each field's provenance, with no celebration.

## Data and server needs

- `runs.ts:180-186`: add `secretScan`, `recordSource`, `parityPublished`, `releaseCallers` and `gateState` from a stored V9 record or release report instead of the hard-coded not-evaluated.
- `protocol.ts:255-285`: extend `ValiditySecurityView` with per-tool rows, a redacted scan location, per-field provenance and grouped gate reasons; keep a secret hit as a count.
- Redact before the wire: `secretExposureScan` returns matched values (`capabilities.ts:131-143`), `evaluateSecurity` joins them into evidence (`gates.ts:951`), and preflight errors interpolate them (`capabilities.ts:263-265`).
- New routes: `GET /api/runs/:runRef/validity/security` (or extend the report), `POST .../validity/probe` for the stub, `POST .../validity/scan` plus `DELETE` to discard, and `POST .../validity/findings`.
- The stub probe can reuse `evaluateSecurity` (`gates.ts:930-953`) in a test mode; its rejection already depends on a recomputed verifier.
- Disclosure projection from `evaluateDisclosureGate` (`disclosure.ts:177`), with `assertSeedDisclosure` (`:78`) and the strict variant (`:108`) as the sources.
- Store the V9 record with the run; without it the card must keep saying unavailable rather than inferring a pass.
- `measureLiveToolBoundary` is already public (`ops-validity.ts:25-28`) and listed in `api-manifest.json:730` (1109 exports); any new scan or probe export needs the manifest regenerated.

## Accessibility

- Current strengths: state badges carry text, not color alone (`evidence-card.tsx:126-128`), the section has an `aria-label` (`:79`), counts use tabular figures (`:97,102`), and each row prints its source (`:129-131`).
- The boundary and scan rows are static text today, so reduced motion is already satisfied; any new settle animation must stay under the level-1 budget and be skippable.
- Missing: a keyboard path through the tool table and probe dialog, focus return to the originating row after discard, and Escape/back from every panel.
- Tool names need a copy button and `select-all`, not only `break-all` (`:105`); the twelve-name cap needs an expandable remainder.
- "Tool boundary", "declared", "exposed", "parity" and "seed disclosure" need first-use tooltips; the farm "Security" desk makes "security" ambiguous.
- Any new table needs a caption and column headers; hit counts should use tabular figures; state must remain icon + text at 200% zoom.

## Player mental model and learnability

- **Prerequisites:** a tool surface has declared schemas and an actual exposure; V9 is a security gate; a credential in a public payload is a leak.
- **Likely misconception:** "`declaredToolsOnly: true` means the boundary is fine." It is a claim; the gate must measure the boundary and scan for secrets. A second misconception is that the farm's "Security" desk (alarms, locks) is V9 - the card must say "tool-boundary security" everywhere.
- **First success:** see one undeclared exposed tool detected, with its name and a fail chip.
- **Teaching order:** declared -> exposed -> boundary -> secret scan -> record provenance -> disclosure -> gate.
- **Safe practice:** the stub probe uses a synthetic credential-shaped value in a scratch payload; nothing real is exposed and the record is discarded.

## Usability risks

- **A stub boolean passes as measured evidence** - prevention: the provenance panel labels every defaulted field and the probe is marked a test; recovery: file a finding.
- **An undeclared tool hides in a long list** - prevention: filter to mismatches first and count them; recovery: open the tool row.
- **A secret hit is shown by echoing the value** - prevention: always redact to a location, never render the raw `exposedSecrets` list; recovery: discard the scratch payload.
- **Disclosure helpers exist but never gate** - prevention: the disclosure panel shows each caller, and V12 is only mandatory in the strict profile (`gates.ts:287-315`); recovery: file a finding.
- **The live boundary is mistaken for the run's boundary** - prevention: label the source chip and the measurement time; recovery: re-measure and compare against the stored run record.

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
- Is a live-registry boundary acceptable for an old run, or must V9 be stored per run before the card can claim anything?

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
- [ ] A scan that did not run reads "not scanned", never "clean".
- [ ] The card states whether it measured the live registry or the run's stored surface.

## Core dependencies (out of scope)

- Tool schemas, provider-visible tools and boundary measurement are engine/validity authority.
- Secret scanning, seed disclosure and prompt parity are validity authority.
- The release gate consumes V9; the UI displays its verdict, provenance and reasons.
