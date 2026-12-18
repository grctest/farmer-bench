# Errata rerun and retention - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/16-errata-rerun-and-retention-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every cited symbol was relocated this run; older line numbers are retired.

## Verdict

Not supported as a player experience - the policy itself is real: errata annotations, `rulesHash`/`scoringHash` provenance, a `harness_error`-only replacement rule and a retained seed are all implemented in season/validity authority, and the CLI writes errata into the season report. No dashboard route projects any of it. The player sees a raw `failureClass` in the run-artifact "Run outcome" row, a raw `rulesetId: realism_v1` in run detail, and a V3 not-published line. Newly noted this run: `seasonErrataAnnotations` (`reports.ts:416-438`) has a real shape - it marks harness failures as replaceable and other attempts as not - but `SeasonReportView` carries no errata field, so even the season report route that exists cannot surface it.

## What the prompt asks for

- Know the policy: no overwrite, and a rerun required after a rule change.
- Detect drift: a changed `rulesHash` or `scoringHash` creates a new-entry requirement.
- Force a fresh run; errata cannot stand in.
- Bound replacement to `harness_error` only, never `provider_failure`.
- Retain the original seed and evidence beside a replacement.
- Wire the leaderboard, season report and release to consult drift/rerun/replacement rules.
- Label an unenforced rule as advisory, not a pass.
- Probe republishing pre-change evidence and replacing a provider failure in labelled tests.
- Show "not recorded" for an unknown outcome rather than defaulting to harness error.
- Keep hashes copyable, wrapped visually, and paired with plain-language labels at 360 px.

## Current UX support

Legend: yes = rendered end to end; partial = a raw value or generic state exists; no = nothing reaches the screen. Evidence view, juice 0.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Freshness card with evidence state | no | no | no | No `errata`/`retention` section in `evidence-card.tsx:739-813` |
| `rulesHash` / `scoringHash` in provenance | partial | no | no | Provenance fingerprint is shown as a raw string (`validity-summary.ts:249-273`, `evidence-card.tsx:815-824`); hashes themselves are not projected |
| Drift detection as new-entry requirement | no | no | no | Engine computes hashes (`attempt.ts:108-110`, `production-verifiers.ts:108-120`); no view carries old/new pairs |
| Rerun-required notice | no | no | no | No such notice in `release-evidence.ts:20-130`; V3-errata is a not-published line (`release-evidence.ts:29-34`) |
| Replacement bound to `harness_error` | no | no | no | `season/manager.ts:290-293` enforces it in engine authority; no UI action exists |
| Retained original seed beside replacement | no | no | no | `season/attempt.ts:232-268` builds a harness attempt with its own seed; no retention panel |
| Outcome read as `harness_error` / `provider_failure` / not recorded | partial | no | no | Raw `failureClass` is printed in `outcomeRow` (`validity-summary.ts:215-226`); no plain-language mapping |
| Leaderboard / season report / release wiring | no | no | no | Only a static completeness wiring claim (`validity-summary.ts:513-518`); no drift consumers listed |
| Republish probe with refusal | no | no | no | No probe concept in the client |
| Provider-failure Replace disabled with visible reason | no | no | no | No Replace control exists |
| "Not published" entry naming errata and retention | no | no | partial | `release-evidence.ts:29-34` names errata/retention as not published; rendered as a muted line (`release-panel.tsx:257-267`) |
| Keyboard / 360 px / axe-clean on probe | n/a | n/a | n/a | No probe dialog exists to audit |

## Gaps

- **No season-report projection.** `SeasonReport` carries errata annotations (`reports.ts:91-111,416-438`) and the CLI passes them in (`cli.ts:280-288`), but `SeasonReportView` projects only totals, failures and a leaderboard. No dashboard route serves a season report at all, so the one place the policy is written is unreachable from the UI.
- **The only player-visible value is a raw failure class.** `outcomeRow` prints `failure class: ${input.failureClass}` (`validity-summary.ts:215-224`), e.g. `provider_failure`, with no plain-language explanation, no replacement rule and no next step.
- **Raw ruleset id on run detail.** `RunDetail` prints `Ruleset: detail.manifest.rulesetId ?? '—'` (`RunDetail.tsx:367`), and Compare prints raw ruleset ids (`CompareScreen.tsx:148-149,242`), with no explanation that `realism_v1` is a ruleset and not an outcome.
- **No drift view.** `rulesHash` and `scoringHash` are computed (`attempt.ts:108-110`, `orchestration.ts:51-64`, `production-verifiers.ts:108-120`) but only a generic "provenance fingerprint" is shown (`validity-summary.ts:249-273`); there is no old/new pair and no "rerun required" state.
- **The replacement rule is invisible.** `season/manager.ts:290-293` throws "Only an archived harness_error attempt can be replaced"; the player cannot see which attempts are replaceable or why `provider_failure` is not.
- **Retention has no surface.** The retained seed/evidence fields exist on harness attempts (`attempt.ts:232-268`) but nothing renders original and replacement as two linked rows.
- **Wiring cannot be inspected.** `validity-summary.ts:513-518` hard-codes one wiring claim; there is no per-consumer list for leaderboard, season report and release.
- **No probes or receipt.** Nothing republishes pre-change evidence or attempts a provider-failure replacement, and nothing keeps a refusal with the rule change named.

## Proposed UX

Add an Evidence freshness card to the run report's Report tab and a freshness row to the release panel; reuse **EvidenceDrawer**, **Badge**, the checklist table pattern, and the probe/receipt vocabulary. No new desk.

- **Freshness card** header: `Evidence · current / stale / rerun required`, with the rule hash (short form + full copy), `scoringHash`, evidence age and retained-attempt count. Absent means "not recorded", never current.
- **Drift panel**: the changed hash with old and new values paired, each wrapped visually but copyable in full, plus the plain sentence "This rule change requires fresh runs. Errata cannot stand in for a rerun."
- **Retention panel**: one row per attempt with `Outcome` (`harness error`, `provider failure`, `outcome not recorded`), `Replaceable` (yes/no with reason), and the retained seed/evidence reference. `Replace` is disabled for `provider_failure` and unknown outcomes with the reason written on the row, not only in a tooltip. A replacement is two linked rows - original and replacement - never an in-place overwrite.
- **Wiring panel**: separate rows for leaderboard, season report and release, each `consults` / `not consulted` / `not known`, with the source of the claim.
- **Republish probe** (labelled test): fixed to pre-change evidence, no editable path; expected "refused with the rule change named" beside the observed refusal.
- **Replacement probe** (labelled test): selects a `provider_failure` attempt and expects rejection; keeps both attempts visible until `Restore`.
- **Receipt**: rule hash, evidence era and retained seed side by side, retained until dismissed. Every raw hash and attempt id is paired with a plain-language label.

Primary flow: Runs → run detail → Report → Freshness card → Drift → Retention → Republish probe → read the refusal → check wiring → `File finding` or `Restore`.

## Data and server needs

- Extend `SeasonReportView` with the errata annotations already on `SeasonReport` (`reports.ts:91-95,416-438`) and serve a season-report route; without this, no freshness UI can be honest.
- Publish a `freshness` view on `RunReportView`: `rulesHash`, `scoringHash`, `era`, `state`, drift pairs, attempt rows with `failureClass` mapped to plain words, `replaceable` + reason, retained seed and evidence reference, and a consumer list.
- Add read-only probe routes that (a) attempt republish of pre-change evidence in a copy and (b) attempt replacement of a `provider_failure` attempt, returning expected/observed verdicts. Never mutate a real archive entry.
- Replace the hard-coded wiring claim with real consumer data from season/report/release authority (`validity-summary.ts:513-518`).
- Redaction: hashes are digests, copyable but never editable; the seed is a whole-number label; probes are unranked and never persisted into a real season report.

## Accessibility

- Keyboard path through the freshness card, retention list and probe dialogs; focus returns to the originating row.
- States are icon + text: `current`, `stale`, `rerun required`, `replaceable`, `rejected`, `not recorded`. "Stale" is never only an amber badge.
- Hashes and seeds use tabular monospace figures; long hashes wrap visually but copy in full; old/new are paired.
- Reduced motion: no stamp animation on a stale mark; the state change is textual and immediate.
- Tooltips on first use for "errata", "retention", "harness error" and "provider failure".
- 360 px: hashes wrap under their labels, retention rows stack with no horizontal scroll; `Replace` and `Restore` are 44 px.
- Axe clean with the probe open; an attempt's accessible name includes its outcome word.

## Player mental model and learnability

- **Prerequisites:** evidence is tied to the rules that produced it; an erratum corrects text; a rerun produces new evidence; only harness errors can be replaced.
- **Likely misconception:** "errata can fix old evidence" or "any failed attempt can be replaced." Only harness errors can, and a rule change needs fresh runs.
- **First success:** change a hash and see the evidence marked stale with a rerun requirement.
- **Teaching order:** provenance → drift → rerun → retention → replacement probe → release.
- **Safe practice:** both probes are labelled and reversible; no archive entry is overwritten.

## Usability risks

- **Stale evidence looks current** - prevention: the rule hash sits beside the evidence with a stale badge; recovery: rerun.
- **A provider failure is replaced** - prevention: the outcome label and a disabled `Replace` with its reason (`season/manager.ts:290-293`); recovery: file a finding.
- **A replacement drops the original seed** - prevention: retained evidence is shown before and after the swap as two linked rows; recovery: file a finding.
- **Drift is detected but never consulted** - prevention: the wiring panel shows each consumer; recovery: file a finding.
- **A long hash is truncated so two eras look identical** - prevention: first/last four characters plus full copy, old/new paired; recovery: copy the full hash.
- **An unknown outcome reads as harness error** - prevention: an explicit `outcome not recorded` state; recovery: file a finding. The current raw `failureClass` row (`validity-summary.ts:215-224`) does not do this.

## Emotional experience and pacing

- **Before:** skepticism - an archive entry is only as good as the rules it ran under.
- **During:** diligence, a curator's care as hashes and outcomes are checked.
- **After:** confidence when stale evidence is refused; concern when the archive let it through.
- **Peak and ending:** the peak is stale evidence refused at release; the ending is fresh evidence or a filed finding.
- **Feeling to remove:** the neutrality of a raw `provider_failure` string on an otherwise clean report (`validity-summary.ts:221-223`).

## Juice and feedback moments

Evidence view - level 0 ledger; level 1 for probe results only.

- **Evidence is current** (level 0): the card settles with its rule hash; reduced motion: instant; sound: none.
- **Stale evidence is refused** (level 1): a calm amber card naming the rule change; reduced motion: static card; sound: one low note, opt-in, visual twin always present.
- **A fresh bundle is released** (level 1): a static stamp with the current hash; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see rule hashes, or only "evidence is stale"?
- What counts as a rule change - only hashes, or also catalog and calibration edits?
- Should an erratum ever publish without a rerun, and with what warning?
- How long should replaced evidence be retained - one replacement or the whole chain?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A changed `rulesHash` or `scoringHash` marks evidence stale and requires a rerun.
- [ ] A `provider_failure` attempt cannot be replaced; a `harness_error` attempt can, with its original seed and evidence retained.
- [ ] Reports and release consult drift, rerun and replacement rules.
- [ ] Stale evidence cannot be published.
- [ ] An unrecognized outcome shows "not recorded" and is not replaceable.
- [ ] No raw hash, attempt id or outcome code appears without a plain-language label.
- [ ] `Replace` is disabled with a visible reason for `provider_failure`, enabled only for `harness_error`.
- [ ] The freshness state and changed hash are visible before the republish probe and kept in the receipt.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test replaces a harness error and asserts the original seed and evidence reference are still present.

## Core dependencies (out of scope)

- Rule-change detection, the rerun requirement and retention assertions are validity authority (`attempt.ts:108-110`, `production-verifiers.ts:108-120`, `season/manager.ts:290-293`).
- Replacing a harness-failed attempt is season-manager authority; the UI displays the swap and the retained original (`season/attempt.ts:232-268`).
- Errata annotation is season-report authority (`reports.ts:416-438`, `cli.ts:280-288`); the UI projects it once a route exists.
- Leaderboard, season report and release consume these rules; the UI shows whether they do and what they decided.
