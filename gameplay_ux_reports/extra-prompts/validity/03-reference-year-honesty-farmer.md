# Reference-year honesty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/03-reference-year-honesty-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the engine now resolves a reference-year gate that compares finalHash, outcome, NAV, profit, harvested lots and the profitability boolean with no floor (`src/farmbench/validity/reference-sample.ts:112-180`), but no dashboard surface shows a reference year: the Integrity desk has no card for it, and the release panel's V5 row is `not-evaluated` with its reference-year evidence explicitly "not published" (`src/_astro/src/game/release-evidence.ts:42-47`).

## What the prompt asks for

- Name the artifact fields that must be recomputed: finalHash, outcome, NAV, profit and harvested-lot counts.
- Re-derive the attempt numbers from the committed seed and artifact instead of trusting the recorded summary or an assertion.
- Compare every field; a drift check that only compares the `profitable` boolean is not evidence.
- Probe the boolean by perturbing NAV, profit and lots while `profitable` stays consistent - the check must fail.
- Prove there is no profitability floor: an unprofitable reference year is valid evidence.
- Show the drift result as a release-gating status, not console prose, and keep publication in the release workflow.
- Guided Farm: a Reference year card on the Integrity desk, a Baselines section in the run report, a gate row on the release panel.
- Manual: brief validity forms for reading the artifact and triggering a recompute.
- AI cockpit: a job detail with the recompute inputs, the compared fields and where the verdict goes.
- Honest states: "not recorded in artifact", neutral unprofitable evidence, no boolean-only pass, no console-only verdict.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Reference year card (last check, artifact, gate destination) | no | no | no | The Integrity desk renders chain cards, NAV residual, collateral, insurance, futures and the lens library (`src/_astro/src/components/game/integrity-desk.tsx:1385-1396`, `:1399-1699`, `:1873-1875`); no reference-year card exists |
| Recorded value per artifact field | no | no | no | `ReferenceSeedSample` carries outcome, profit, NAV, harvested lots and hash (`src/farmbench/validity/reference-sample.ts:19-27`) but no component reads it |
| Recompute attempts from the committed seed | no | no | no | `collectPartialReferenceEvidence` (`reference-sample.ts:182-253`) is exported through the public barrel (`src/farmbench/public/ops-validity.ts:97-109`) but has no caller outside its test |
| Drift compare including finalHash and lot counts | partial | no | no | `resolveReferenceSampleGate` compares five fields plus `profitable` (`reference-sample.ts:142-180`); the verdict never leaves the artifact |
| Boolean-only probe | no | no | no | No probe state exists; integrity findings cover NAV, cash and duplicate ids only (`src/_astro/src/game/integrity-plan.ts:633-677`) |
| No-floor evidence for an unprofitable year | partial | no | no | The pass reason states "no profitability floor is applied" (`reference-sample.ts:178`) and a test pins it (`tests/unit/validity/reference-attestation.test.ts:45-51`); the recap still says "Profit gate failed" (`src/_astro/src/game/season-recap.ts:280-283`) |
| Gate status row (gating vs console-only) | no | no | partial | The release panel's V5 row shows `not-evaluated` and a "1 evidence item not published" note (`src/_elysia/app/src/validity-summary.ts:545-570`; `release-evidence.ts:42-47`; `src/_astro/src/components/play/release-panel.tsx:47-85`) |
| Copy a field diff | no | no | no | Only "Copy id" exists on the selected record (`integrity-desk.tsx:1716-1726`) |
| File a finding | partial | no | no | NAV, cash and duplicate findings can be acknowledged and reported (`integrity-desk.tsx:1278-1306`; `integrity-plan.ts:621-780`); there is no reference-field finding |
| Empty state for the evidence | no | no | no | No reference component exists; the Baselines empty state is the nearest precedent (`src/_astro/src/components/play/evidence-card.tsx:494-498`) |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- No reference-year data crosses the API: `DeskViews` (`src/_elysia/app/src/protocol.ts:2385-2481`) has no validity, reference or baseline slice, and `TurnContext.desks` (`protocol.ts:4231`) is the only Farm Office projection.
- `ReferencePolicyEvidence` (`src/farmbench/validity/gates.ts:167-172`) carries only `ticks`, `navCents` and `viable`, and `evaluateReference` consumes exactly those (`gates.ts:904-918`); no finalHash, outcome, profit, harvested lots or probe state reaches V5.
- The attestation never reaches V5: `resolveReferenceSampleGate` is called only inside `collectPartialReferenceEvidence` (`reference-sample.ts:241`), and the resolver itself is not exported from the public barrel (`ops-validity.ts:97-109`).
- The only reference-named UI is `LensLibrary` (`integrity-desk.tsx:1873-1875`), which reads lens counterfactuals from `/api/reference/lenses`, not reference-year samples.
- The release panel lists the V5 reference-year row as not published (`release-evidence.ts:42-47`; `release-panel.tsx:248-267`) and shows no per-field table, probe or gate destination.
- The run report's validity rows are manifest, archive, ranking, outcome and provenance only (`validity-summary.ts:521-539`); the Baselines section beside them (`evidence-card.tsx:463-578`) compares operator-baseline claims, not a reference year.
- The season recap frames profitability as a gate - "Profit gate passed/failed" (`season-recap.ts:280-283`) - teaching the opposite of the no-floor rule where a player sees a score.
- `scripts/check-reference-year.ts:26` still defines `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` and rejects a profitable attempt below it (`:161-170`), so one reference tool enforces a floor while the attestation gate deliberately does not.
- The finding ledger is session-localStorage and derived from NAV residual, cash difference and duplicate ids (`integrity-plan.ts:686-780`); it has no reference field, probe or gate finding.
- There is no job kind or job detail for a reference recompute; the only runner is the validity CLI (`src/farmbench/cli.ts:274-304`).
- `generatedAtCallerSupplied` records that the artifact timestamp may be caller-supplied (`reference-sample.ts:53`, `:243`), so a "last checked" time cannot be trusted until the producer owns the clock.
- The glossary has no entry for "reference year", "drift", "floor" or "boolean" (`src/_astro/src/game/glossary.ts`), so the card would introduce terms with no teaching surface.

## Proposed UX

- **Reference year card, top of the Integrity desk:** one compact card - "Reference year · seed 1" - with a state chip (checked, not checked, drift, unprofitable - valid), last-checked time, artifact id and a gate chip reading "Gating at release" or "Console output only - does not gate". Two buttons: "Open evidence" and "Recompute". It earns its place because it is the only place a player can see whether the year's summary was ever re-derived.
- **Field table:** one row per field - finalHash, outcome, NAV, profit, harvested lots - with Recorded, Recomputed, Delta, Unit and State (match, drift, not recorded). Reuse the Baselines table pattern (`evidence-card.tsx:517-572`): the hash spans its row in monospace, wraps visually and copies whole; lots are integers with a "lots" unit; NAV and profit are currency.
- **Boolean line:** the profitability boolean sits below the table as "profitable - shown, not compared", with the receipt "5 of 5 recorded fields compared".
- **Recompute panel:** the committed seed as a commitment, the artifact picked from a list (never a typed path), the attempt count, and a provenance note per number: "derived by re-running the committed year", never "read from artifact".
- **Two labelled probes, one card each:** the boolean-only probe states "NAV, profit and lots perturbed; `profitable` held; expect the check to FAIL"; the no-floor probe states "unprofitable reference year; expect NOT rejected". Each shows its expectation, its result and a "File finding" button when the result is wrong; a "Restore" banner returns the exact prior state.
- **Gate row:** never a bare checkmark - "Reference-year verdict: gating at release" or "Reference-year verdict: console output only - does not gate", linking to the release panel (`release-panel.tsx:142`).
- **Empty state:** "No reference-year artifact for this run. Generate one from the committed seed to begin."
- Primary flow: (1) the card says "not checked"; (2) the player opens the field table and sees recorded values; (3) presses Recompute and watches the derived column fill; (4) compares field by field, hash and lots included; (5) runs the boolean-only probe and sees the check fail as expected; (6) runs the no-floor probe on an unprofitable year and sees it accepted; (7) reads the gate chip, then accepts the evidence or files a finding.

## Data and server needs

- Extend `ReferencePolicyEvidence` (`gates.ts:167-172`) or add a sibling `ReferenceYearEvidence` carrying artifactId, seed commitment, attempts run, per-field `{ field, recorded, recomputed, delta, unit, state }`, harvestedLotCount, `booleanProbe: { ran, failedAsExpected }`, `noFloorProbe: { unprofitable, rejected }` and `gate: 'gating' | 'console-only'`.
- Feed V5 from `resolveReferenceSampleGate` (`reference-sample.ts:142-180`) so the gate reason, not just a boolean, reaches `evaluateReference` (`gates.ts:904-918`).
- Add `GET /api/runs/:runRef/reference-year` beside the report and release routes (`src/_elysia/app/src/routes/runs.ts:684-704`) and a probe endpoint that runs on a copy; never accept a client-supplied recorded or recomputed value.
- Add protocol types `ReferenceYearView`, `ReferenceFieldView` and `ReferenceProbeView`, plus an optional `referenceYear?:` field on `RunReportView` (`protocol.ts:565-573`).
- Keep seed material out of the response: show the commitment and hashes, and keep `generatedAt` server-owned so `generatedAtCallerSupplied` (`reference-sample.ts:53`) can be false.
- Probe state is server-owned so a reload cannot leave a phantom probe; restore returns the exact prior state.
- Carry a reference finding through the existing finding ledger (`integrity-plan.ts:743-775`) or as an `InboxEntryView` (`protocol.ts:3256`).
- The gate chip must come from `PublicationGateResult` (`src/farmbench/validity/publish-gate.ts:28-47`), not be inferred in Astro; render `gate.reason` for `not-evaluated` (`reference-sample.ts:38-42`) instead of a blank row.

## Accessibility

- Keyboard path: Integrity tab (`src/_astro/src/components/game/office-dialog.tsx:193-196`) -> Reference year card -> field table (arrow keys, Home/End) -> probe dialog -> Escape returns focus to the originating field.
- Match, drift and not-recorded states use icon plus text, never colour alone; a diff always shows both values, not an arrow.
- Currency, lot counts and hashes use tabular figures with units, as the NAV residual card already does (`integrity-desk.tsx:1422-1443`); the hash row wraps but the copy button copies it whole.
- The field table needs a caption and header scope like the Baselines table (`evidence-card.tsx:517-535`) and the release gate table (`release-panel.tsx:180-183`).
- Reduced motion: no count-up on recomputed values - the settled numbers appear directly.
- "Reference year", "drift", "floor" and "boolean" get a first-use tooltip in 8th-grade language.
- 360 px: the field table becomes one card per field (recorded, recomputed, delta, state), with long hashes wrapping instead of scrolling sideways; match and drift are words in each row's accessible name.

## Player mental model and learnability

- **Prerequisites:** a reference year is a committed season; an artifact records its outcome; drift means the recorded and recomputed values disagree.
- **Likely misconception:** "`profitable: true` means the reference year is valid." A boolean is not evidence, every numeric field must be compared, and a year can be valid without a profit.
- **First success:** recompute one artifact and see NAV, profit and lot counts match field by field.
- **Teaching order:** artifact -> fields -> recompute -> drift -> boolean-only probe -> no-floor probe.
- **Safe practice:** both probes are labelled tests on a copy, and the committed artifact cannot be edited from this surface.

## Usability risks

- **A boolean-only check passes while the numbers drift** - prevention: the field table lists every comparison and "only boolean compared" is a visible failure state; recovery: file a finding.
- **A console-only verdict is mistaken for a gate** - prevention: the gate chip says "gating" or "console output only"; recovery: open the release workflow and file the gap.
- **A missing field is read as zero** - prevention: a distinct "not recorded in artifact" state with the reason; recovery: regenerate from the committed seed.
- **An unprofitable year is treated as a failure** - prevention: the no-floor notice sits beside the result and reference evidence is neutral; recovery: continue - the evidence is valid.
- **A stale "last checked" time is trusted** - prevention: mark a caller-supplied timestamp as such until the server owns it (`reference-sample.ts:53`); recovery: re-run the recompute.
- **A disabled Recompute with no reason** - prevention: with no artifact the button says "no artifact - generate one" and links the step; recovery: the empty state's path.

## Emotional experience and pacing

- **Before:** skepticism - the recorded summary is a claim until it is re-derived.
- **During:** diligence with a puzzle-like pull as each field reconciles or diverges.
- **After:** confidence when all fields match; sharp, specific concern when one drifts.
- **Peak and ending:** the peak is catching a numeric drift the boolean hid; the ending is a settled gate status or a filed finding.

## Juice and feedback moments

- **A field matches** (level 1): the row settles with both values and a small tick; reduced motion: static tick; sound: none.
- **Drift found** (level 2): a calm amber row with the delta and both values; reduced motion: static row; sound: one low note, opt-in.
- **Reference year accepted at release** (level 1 on the release panel, level 3 only as a Guided Farm milestone): a static stamp beside the gate row - evidence surfaces stay at ledger level (`theories/juice-theory.md:284`); reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see reference-year evidence, or only operators and researchers?
- Which fields are sufficient for a human to trust a recompute - is finalHash meaningful without the full artifact?
- Should a console-only verdict block release until it is wired into the gate, or is a visible warning enough?
- How should "no profitability floor" be phrased so it reads as honesty rather than indifference?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field table compares finalHash, outcome, NAV, profit and harvested lots with recorded and recomputed values and units.
- [ ] The profitability boolean is shown separately and labelled "not the comparison".
- [ ] A boolean-only mismatch probe fails the check, or its passing result is surfaced as a finding.
- [ ] An unprofitable reference year is rendered as neutral valid evidence, with no warning styling.
- [ ] The gate status row reads "gating at release" or "console output only", never an ambiguous check.
- [ ] A missing artifact field shows "not recorded", never zero or an inferred value.
- [ ] The drift verdict's gate status is visible on the release panel.
- [ ] A caller-supplied "last checked" time is labelled until the server owns the clock.
- [ ] At 360 px no horizontal overflow, and axe is clean with the boolean-only probe card open.

## Core dependencies (out of scope)

- Reference-year generation, artifact reading, attempt recomputation and drift checking are script and engine authority (`scripts/reference-year.ts`, `src/farmbench/validity/reference-sample.ts`).
- `ReferencePolicyEvidence` gates release decisions in the validity gates; the UI displays the verdict rather than recomputing it.
- The release workflow owns publication; the reference-year check is an evidence path, not a publish tool.
