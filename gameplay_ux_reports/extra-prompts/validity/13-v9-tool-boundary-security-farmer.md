# V9 tool-boundary security - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/13-v9-tool-boundary-security-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the tool boundary is measured, the capability matrix and secret scan exist and V9 is evaluated with a verifier, but no dashboard surface shows the declared versus exposed lists, the scan, the record's provenance or the gate; the one seed statement is static copy.

## What the prompt asks for

- Know what V9 proves: declared tool boundary, secret exposure and seed disclosure.
- Compare exported schemas against the provider-visible tool surface, and fail an exposed-but-undeclared tool.
- Scan a scratch public payload for a credential-shaped value and see only a redacted location.
- Show each V9 field's provenance - boundary measurement, secret scan, disclosure check or defaulted boolean.
- Reject a bare `declaredToolsOnly: true` stub record.
- Show that seed disclosure and prompt parity are invoked by a release path.
- Fail closed on a forbidden capability, an exposed secret or missing declared-tool evidence, and see the block at release.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| V9 card with gate state and record source | no | no | no | `evaluateSecurity` (`src/farmbench/validity/gates.ts:930-953`) produces `pass` and an evidence string; nothing renders it |
| Declared versus exposed tool table | no | no | no | `measureToolBoundary` (`src/farmbench/validity/capabilities.ts:283-301`) compares lists from `providerVisibleTools` and `exportToolSchemas` (`src/farmbench/tools/registry.ts:986,1052`); `/api/catalog` (`src/_elysia/app/src/routes/config.ts:41-75`) lists tools once, not as declared vs exposed |
| Undeclared tool fails the boundary | partial | no | no | It fails server-side: `measureToolBoundary` returns `undeclared`, and `capabilityEnforcementReport` sets `declaredToolsOnly` from it (`capabilities.ts:330-338`) |
| Secret scan panel with redacted location | no | no | no | `secretExposureScan` (`capabilities.ts:131-145`) returns the matching secret values themselves; no UI exists, and see the echo risk below |
| Record provenance: measured / scanned / defaulted | no | no | no | `capabilityEnforcementReport` (`capabilities.ts:305-355`) collapses everything into booleans and lists |
| Stub `declaredToolsOnly: true` rejected | partial | no | no | `evaluateSecurity` requires `clean(security) && verified` (`gates.ts:943-947`), so a stub without a recomputing verifier fails - but only in a CLI report |
| Disclosure and parity have release callers | no | no | no | `assertSeedDisclosure` (`src/farmbench/validity/disclosure.ts:78-99`), the strict variant (`:112-145`) and `evaluateDisclosureGate` (`gates.ts:611-651`) exist; V12 is conditional and no release surface shows callers |
| Gate row with each failure reason | no | no | partial | `src/_astro/src/components/play/evidence-card.tsx:67-98` renders gate rows, but its five rows are manifest, archive, ranking, outcome and provenance (`src/_elysia/app/src/validity-summary.ts:18-136`) - V9 is not among them |
| Honest "not scanned" | no | no | no | No scan surface exists |
| Never echo a secret | no | no | no | `evaluateSecurity` interpolates `security.exposedSecrets.join(',')` into its evidence text (`gates.ts:951`), so a hit prints the secret value |
| Finding workflow | no | no | no | No validity finding action exists |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- No frontend or route imports the V9 machinery. `capabilityEnforcementReport`, `measureToolBoundary`, `capabilityMatrix` and `secretExposureScan` are consumed only by `scripts/validity-gates.ts:366-375`, `publish-gate.ts` and the production verifiers.
- The only seed statement in the UI is static copy: "Local artifact metadata. No seed is exposed." (`src/_astro/src/islands/RunDetail.tsx:253-256`). It is a claim, not a check, and it sits beside the manifest hash rows.
- `secretExposureScan` returns secret values (`capabilities.ts:138-144`) and `evaluateSecurity` writes them into the gate evidence (`gates.ts:951`), which contradicts the prompt's "never echo a secret". The fix is to return locations or a redacted marker, but that is validity authority; the UI must never render the raw list either way.
- The record has no provenance: `capabilityEnforcementReport` reports `declaredToolsOnly`, `forbiddenCapabilities` and `exposedSecrets` without saying which came from a measurement, a scan or a default (`capabilities.ts:330-355`).
- V9's failure reasons are one sentence in `evidence`; there is no structured reason list for a card to group.
- The disclosure helpers have no visible caller graph: V12 is emitted only when disclosure evidence is supplied (`gates.ts:611-618`) and is not in `MANDATORY_GATE_IDS` (`:287-298`).
- The Integrity desk has no security card; its chains are collateral, futures margin, insurance, storage and manure (`integrity-desk.tsx:29-55`).
- No stub probe, redacted scan panel, discard path or finding exists.

## Proposed UX

- **Integrity desk -> Security tab, V9 card:** gate chip (Pass / Fail / Not reported), record source chip (Measured / Stub / Mixed), last run and the seed commitment (digest only, with "the seed itself is never shown").
- **Declared versus exposed table:** tool name, declared, exposed and a state chip (Match / Undeclared / Declared only). It filters to mismatches first and shows the mismatch count; every tool name is copyable.
- **Secret scan panel:** the scratch payload name, a verdict (Hit / Clean / Not scanned), and on a hit "[redacted] at payload line 14" - never the value. The panel explains why the value is never shown.
- **Record provenance panel:** one row per V9 field - `declaredToolsOnly`, `forbiddenCapabilities`, `exposedSecrets`, `disclosure`, `parity` - with source (Boundary measurement / Secret scan / Disclosure check / Defaulted boolean) and a plain note when defaulted.
- **Disclosure panel:** seed commitment state, prompt parity state, and each caller - "release: called" or "not called" in amber.
- **Stub probe card:** submits `{ declaredToolsOnly: true }` in a labelled test, states the expectation ("rejected") and what a pass would mean ("a finding"), with Discard.
- **Gate row:** V9 with grouped reasons - forbidden capability, exposed secret, missing declared-tool evidence - each linking to the panel that produced it.
- **Empty state:** "No V9 evidence for this run. Run the validity checks on a seed-1 season."
- Primary flow: (1) notice the card's state and provenance chips; (2) open the declared and exposed lists; (3) run the boundary measurement and read any undeclared tool; (4) scan a scratch payload; (5) submit the stub and see it rejected; (6) check disclosure callers; (7) attempt release and read the V9 block - or file a finding if it passed.

## Data and server needs

- Add `GET /api/validity/security` returning `{ gate: { state, reasons }, record: { declaredToolsOnly, forbiddenCapabilities, exposedSecrets: { count, locations }[], provenance: Record<field, 'measured' | 'scanned' | 'disclosure' | 'defaulted'> }, tools: { declared, exposed, undeclared, missing }[], disclosure: { commitment, parity, callers }, scan: { payload, verdict, location? } }`, projected from `capabilityEnforcementReport`, `measureToolBoundary` and `evaluateDisclosureGate`.
- Change the secret-hit projection to a redacted location before it crosses the wire: `secretExposureScan` currently returns values (`capabilities.ts:131-145`) and the gate evidence prints them (`gates.ts:951`); the route must map any hit to `{ redacted: true, location }`.
- Add `POST /api/validity/security/probe` (stub record) and `POST .../scan` (scratch payload) with `DELETE` to discard; the real record and real payloads are never edited.
- Add V9 to `ValiditySummaryView` rows (`protocol.ts:244-260`) with structured reasons instead of one sentence.
- Findings post as `InboxEntryView` entries carrying the tool name or redacted location; never a secret value or the seed.

## Accessibility

- Keyboard path through the tool tables and probe dialog; focus returns to the originating row after discard.
- Match, undeclared, scanned, not-scanned and failed states use icon + text, never color alone.
- Tool names are copyable; counts use tabular figures.
- Reduced motion: no alarm animation on a V9 failure - the state change is textual and immediate.
- "Tool boundary", "declared", "exposed", "parity" and "seed disclosure" get first-use tooltips.

## Player mental model and learnability

- **Prerequisites:** a tool surface has declared schemas and an actual exposure; V9 is a security gate; a credential in a public payload is a leak.
- **Likely misconception:** "`declaredToolsOnly: true` means the boundary is fine." It is a claim; the gate must measure the boundary and scan for secrets.
- **First success:** see one undeclared exposed tool detected.
- **Teaching order:** declared -> exposed -> boundary -> secret scan -> record provenance -> disclosure -> gate.
- **Safe practice:** the stub probe uses a synthetic credential-shaped value in a scratch payload; nothing real is exposed and the record is discarded.

## Usability risks

- **A stub boolean passes as measured evidence** - prevention: the provenance panel labels every defaulted field; recovery: file a finding.
- **An undeclared tool hides in a long list** - prevention: the table filters to mismatches first and counts them; recovery: open the tool row.
- **A secret hit is shown by echoing the value** - prevention: always redact and show only the location, and never render the raw `exposedSecrets` list; recovery: discard the scratch payload.
- **Disclosure helpers exist but never gate** - prevention: the disclosure panel shows each caller; recovery: file a finding.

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

## Core dependencies (out of scope)

- Tool schemas, provider-visible tools and boundary measurement are engine/validity authority.
- Secret scanning, seed disclosure and prompt parity are validity authority.
- The release gate consumes V9; the UI displays its verdict, provenance and reasons.
