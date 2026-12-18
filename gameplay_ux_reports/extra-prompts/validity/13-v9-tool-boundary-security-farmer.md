# V9 tool-boundary security - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/13-v9-tool-boundary-security-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every cited symbol was relocated this run; older line numbers are retired.

## Verdict

Partially supported - this is the one validity prompt with a dedicated evidence section: `V9SecuritySection` renders declared/exposed counts, undeclared tool names, a secret-scan state, provenance-labelled rows and a gate badge, fed by a **live** boundary measurement from the run route. But the measurement is names-only, the secret scan never runs in the dashboard, the gate state is hard-coded `not-evaluated`, and there is no per-tool table, stub probe, scan action or disclosure-caller view. Newly noted this run: the run route now calls `measureLiveToolBoundary()` directly (`routes/runs.ts:189`) and pins `gateState: 'not-evaluated'` with an explanatory `gateDetail` (`routes/runs.ts:191-193`), while `capabilityEnforcementReport` - which can scan real secrets and fail closed - is never called by a dashboard route.

## What the prompt asks for

- Know what V9 proves: tool boundary, secret exposure and seed disclosure.
- Compare exported tool schemas against the tools the provider can actually see.
- Fail on a tool that is exposed but not declared.
- Detect a credential-shaped value in a scratch public payload and show only a redacted location.
- Show every field's provenance: measured, scanned or defaulted boolean.
- Reject a bare `declaredToolsOnly: true` stub record.
- Wire seed disclosure and prompt parity to a release path.
- Fail closed on a forbidden capability, exposed secret or missing declared-tool evidence.
- Keep raw schemas, JSON and credential values off player surfaces.
- Stack the declared/exposed table at 360 px with copyable names and 44 px controls.

## Current UX support

Legend: yes = rendered end to end; partial = a label, count or shell exists; no = nothing reaches the screen. Evidence views target Functional → Reliable with juice 0 (`UX_LENS.md` mode table).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| V9 section on the run report | no | no | partial | `V9SecuritySection` (`evidence-card.tsx:76-148`), mounted at `evidence-card.tsx:800-802` |
| Declared vs exposed tool counts | no | no | partial | `security.declaredTools` / `exposedTools` (`evidence-card.tsx:104-112`), from `measureLiveToolBoundary()` (`routes/runs.ts:189`, `capabilities.ts:309-319`) |
| Match / undeclared / declared-only per tool | no | no | partial | `undeclaredTools` list (`validity-summary.ts:447-449`, `evidence-card.tsx:113-120`); no per-tool row with state |
| Undeclared tool fails V9 | no | no | no | Gate state is hard-coded `not-evaluated` (`routes/runs.ts:191-193`); V9 gate logic is CLI-only (`gates.ts:477-572`) |
| Secret scan with redacted location | no | no | no | `secretScanRow` says "not scanned - never shown as clean" (`validity-summary.ts:312-341`) because the route supplies no `secretScan`; `capabilityEnforcementReport` accepts real secrets (`capabilities.ts:329-369`) but is never called here |
| Record provenance per field | no | no | partial | `provenanceRecordRow` labels measured/stub/mixed/unavailable (`validity-summary.ts:343-383`); the route supplies no `recordSource`, so it renders "unavailable" |
| Disclosure + parity release callers | no | no | no | `disclosureRow` lists callers (`validity-summary.ts:385-407`), but the route supplies none, so it reads "unavailable" |
| Stub `declaredToolsOnly: true` probe | no | no | no | No probe concept in `src/_astro/src/components/play` (`evidence-card.tsx`, `release-panel.tsx`) |
| Gate verdict with failure reasons | no | no | no | `verdictRow` uses the hard-coded `not-evaluated` (`validity-summary.ts:409-425`, `routes/runs.ts:191-193`) |
| "Not scanned" vs clean | no | no | partial | `SECURITY_STATE_LABELS` includes `not-scanned` and `unavailable` (`evidence-card.tsx:54-60`); the row renders the honest unavailable text |
| No raw schema / JSON / secret value | yes | n/a | yes | Section shows names and counts only (`evidence-card.tsx:104-145`); the report's `Download JSON` is an explicit opt-in (`evidence-card.tsx:830-846`) |
| Keyboard / 360 px / axe-clean | partial | n/a | n/a | `<dl>` and `<ul>` with badge text (`evidence-card.tsx:104-145`); no probe dialog to audit |

## Gaps

- **The gate is a fixed string.** `validitySummaryFor` passes `gateState: 'not-evaluated'` and a fixed detail (`routes/runs.ts:188-194`), so `verdictRow` (`validity-summary.ts:409-425`) can never show a pass or a failure reason. The section badge always reads `V9 not evaluated` (`evidence-card.tsx:81-102`).
- **No secret scan runs.** The route supplies `boundary`, `commitmentRecorded`, `gateState` and `gateDetail` only (`routes/runs.ts:188-194`); `secretScan` is absent, so `secretScanRow` returns `not-scanned` (`validity-summary.ts:312-324`). The engine function that would scan real secrets (`capabilities.ts:348-369`) has no dashboard caller.
- **No record provenance.** `recordSource` is absent, so `provenanceRecordRow` returns `unavailable` with "every V9 field would be a defaulted boolean" (`validity-summary.ts:375-382`) - accurate, but it cannot distinguish a stub from a measured record because no record is supplied.
- **Tool table is a count plus a name list.** `V9SecuritySection` prints counts and a comma-joined `undeclaredTools` list (`evidence-card.tsx:104-120`); `boundedNames` truncates at 12 (`validity-summary.ts:275-286`). There is no filterable row per tool with match/undeclared/declared-only state.
- **No stub probe.** A player cannot submit `declaredToolsOnly: true` and watch it rejected. The success criterion "a stub boolean cannot pass" is enforced in validity code (`capabilities.ts:352-367`) but invisible here.
- **Disclosure has no caller view.** `disclosureRow` can list `releaseCallers` (`validity-summary.ts:399-406`), but the route passes none, so "seed disclosure has no release caller" cannot be observed in the dashboard.
- **No release result entry.** `ReleasePanel` shows V1-V13 rows and a missing-gate chip list (`release-panel.tsx:155-174`), not a release-command result naming V9's failure reason; the V9 not-published line is in `release-evidence.ts:78-83`.
- **Scan location is not modelled.** The redacted-location string the prompt requires ("[redacted] at <location>") has no view field; `secretScanRow` reports a count only (`validity-summary.ts:325-332`), which is privacy-safe but not inspectable.

## Proposed UX

Extend the run report's V9 section into a full security card; reuse **EvidenceDrawer**, **Badge**, `<dl>` rows and the probe/receipt pattern. No new desk.

- **V9 card** header: gate state badge (`V9 pass / fail / not evaluated`) plus a provenance chip (`measured / stub / mixed / unavailable`). The caption states what V9 proves and that an unmeasured value is never a pass (`SECURITY_NOTE`, `validity-summary.ts:278-279`).
- **Declared vs exposed table**: filterable by state with mismatches first; each row reads "name - declared / exposed" with the schema id as secondary text and a `match` / `undeclared` / `declared-only` word chip. Counts stay tabular; names are copyable. Never a raw schema dump.
- **Secret scan panel**: a named scratch payload, a `Scan` button, and a verdict of `clean` / `hit` / `not scanned`. On a hit, show only `[redacted] at <location>` and a hit count - never the value, and never in the DOM (`evidence-card.tsx:121-127` already follows the count-only rule).
- **Provenance panel**: one row per V9 field (`boundary`, `secret scan`, `disclosure`, `forbidden capabilities`) with the words `measured`, `scanned` or `defaulted` in every row. A defaulted boolean is never styled like a measurement.
- **Disclosure panel**: seed-commitment state (digest only), prompt-parity state, and a list of release callers. "not called" is a finding chip, not blank.
- **Stub probe** (labelled test): the fixed claim `declaredToolsOnly: true` is preselected; the card shows the expected rejection and the observed verdict side by side. `Discard` restores the prior record. No JSON field.
- **Gate row / receipt**: V9 with each failure reason - forbidden capability, exposed secret, missing declared-tool evidence - and the provenance of each field that produced it, retained until dismissed.

Primary flow: Runs → run detail → Report → V9 card → declared/exposed table → Scan → Stub probe → Disclosure → read the V9 result → `File finding` or `Discard`.

## Data and server needs

- Supply a real release report to the report/release routes so V9's gate state and detail are not hard-coded (`routes/runs.ts:188-194`, `validity-summary.ts:579-613`).
- Publish a `security` view with per-tool rows (name, declared, exposed, state, schema id), a `secretScan` result (`state`, `hitCount`, redacted locations), `recordSource`, `releaseCallers`, `commitmentRecorded`, `parityPublished`, `gateState`, `gateDetail` and per-field provenance. The summary builder already accepts these fields (`validity-summary.ts:41-54`).
- Add a scan route that evaluates a labelled scratch payload using `capabilityEnforcementReport` (`capabilities.ts:329-369`) and returns hits as redacted locations only. Never persist the synthetic credential value.
- Add a stub-probe route that submits `declaredToolsOnly: true` and returns the expected/observed verdict; mark the probe unranked and never attach it to a real run.
- Redaction: values never enter the rendered payload; digests only for seeds; tool names paired with plain names; probe results in a scratch store only.

## Accessibility

- Keyboard path through the tool table, scan panel and probe dialog; focus returns to the originating row on close.
- States are icon + text: `match`, `undeclared`, `scanned`, `not scanned`, `failed`. A secret hit's accessible name contains the redacted location and never the value (`evidence-card.tsx:121-127`).
- Tool names and counts are tabular and copyable; table captions and `<th scope>` carry the meaning.
- Reduced motion: no alarm animation on a V9 failure; the state change is textual and immediate.
- Tooltips on first use for "tool boundary", "declared", "exposed", "parity" and "seed disclosure".
- 360 px: the declared/exposed table collapses to one tool per row with state as a word and no horizontal scroll; filter and probe controls are 44 px.
- Axe clean (no serious/critical) with the probe open; rows read "name - undeclared", not only an icon.

## Player mental model and learnability

- **Prerequisites:** a tool surface has declared schemas and an actual exposure; V9 is a security gate; a credential in a public payload is a leak.
- **Likely misconception:** "`declaredToolsOnly: true` means the boundary is fine." It is a claim; the gate must measure the boundary and scan for secrets.
- **First success:** see one undeclared exposed tool detected in the table.
- **Teaching order:** declared → exposed → boundary → secret scan → record provenance → disclosure → gate.
- **Safe practice:** the stub probe uses a synthetic credential-shaped value in a scratch payload; nothing real is exposed and the record is discarded.

## Usability risks

- **A stub boolean passes as measured evidence** - prevention: per-field provenance words; recovery: file a finding. The current section cannot show this at all (`validity-summary.ts:375-382`).
- **An undeclared tool hides in a long list** - prevention: filter mismatches first and count them (`boundedNames`, `validity-summary.ts:281-286`); recovery: open the tool row.
- **A secret hit is shown by echoing the value** - prevention: redact and show only the location; recovery: discard the scratch payload.
- **Disclosure helpers exist but never gate** - prevention: list each caller; recovery: file a finding.
- **A defaulted boolean looks measured** - prevention: distinct words in every row; recovery: filter to defaulted and file a finding.
- **A "not scanned" row is read as clean** - prevention: the explicit label "not scanned - never shown as clean" (`evidence-card.tsx:123-124`); recovery: run the scan.

## Emotional experience and pacing

- **Before:** skepticism - a security pass is the easiest claim to fake.
- **During:** diligence, a guard's alertness as the lists are compared.
- **After:** confidence when V9 is measured and blocking; concern when a stub could have passed.
- **Peak and ending:** the peak is the stub being rejected or an undeclared tool caught; the ending is a measured V9 pass or a filed finding.
- **Feeling to remove:** the false security of a badge that always reads `not evaluated` (`evidence-card.tsx:81-102`).

## Juice and feedback moments

Evidence view - level 0 ledger, with level 1 only for the instrument-like scan control (UX_LENS mode table).

- **Boundary matches** (level 0): tool rows settle to match; reduced motion: instant; sound: none.
- **V9 fails on a tool or secret** (level 1): a calm amber card with the tool name or redacted location; reduced motion: static card; sound: one low note, opt-in, visual twin always present.
- **V9 passes at release with measured evidence** (level 1): a static stamp with the seed commitment; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see V9 evidence, or only operators?
- How do we explain a tool boundary without exposing an attack surface?
- What counts as a credential-shaped value for a safe test fixture?
- Should a missing disclosure caller always block, or is a visible warning enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each V9 field shows provenance: measured, scanned or defaulted boolean.
- [ ] An exposed but undeclared tool fails V9.
- [ ] A credential-shaped value in a scratch payload is detected and shown only as a redacted location.
- [ ] A stub `declaredToolsOnly: true` record is rejected.
- [ ] Seed disclosure and prompt parity have release callers, or their absence is a finding.
- [ ] A V9 failure blocks release rather than only warning.
- [ ] No raw tool schema, JSON or credential value appears on a player surface.
- [ ] Every field row carries its provenance word; a defaulted boolean never renders as measured.
- [ ] The stub probe and boundary measurement are bounded, preselected and reversible, with the gate state shown before release.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test submits `declaredToolsOnly: true` alone and asserts V9 rejects it.

## Core dependencies (out of scope)

- Tool schemas, provider-visible tools and boundary measurement are engine/validity authority (`capabilities.ts:290-319`).
- Secret scanning, forbidden-capability checks and fail-closed assembly are validity authority (`capabilities.ts:322-369`).
- The V9 gate definition and release workflow decide publication (`gates.ts:320-336,477-572`); the UI displays the verdict, provenance and reasons.
- Seed disclosure and prompt-parity probes are validity tooling; the UI shows the callers it receives, not the probe internals.
