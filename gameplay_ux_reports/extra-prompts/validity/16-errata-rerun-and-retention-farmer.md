# Errata rerun and retention - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/16-errata-rerun-and-retention-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the errata register, drift detection and replacement-only retention live in the validity and season authorities, but no dashboard route projects them; a player sees only raw provenance hashes on the run report and a raw failure class in the runs table.

## What the prompt asks for

- Know the policy: no overwrite, and a rerun is required after a rule change.
- Detect drift from a changed `rulesHash` or `scoringHash` and require a new leaderboard entry.
- Force fresh runs after a rule change; errata cannot stand in for a rerun.
- Bound replacement to `harness_error`; a `provider_failure` may never be replaced.
- Retain the original seed and evidence beside a replacement.
- Wire the leaderboard, season report and release to drift, rerun and replacement rules.
- Label an unenforced rule as advisory, never show it as a pass.
- Probes: republish old evidence (refused), replace a harness failure (original kept), probe a provider failure (rejected), then restore.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Freshness state: current / stale / rerun required | no | no | no | no projection; `src/_astro/src/game/release-evidence.ts:27-33` says errata and retention are not published |
| Changed hash shown with its old and new values | no | partial | no | `evidence-card.tsx:801-810` prints each provenance key once, raw; no era or pairing |
| Drift detected and turned into a new-entry requirement | no | no | no | `detectAdapterDrift` exists (`src/farmbench/validity/bundles.ts:86-116`) but is used only by `disclosure.ts:191` |
| Rule change forces a rerun | no | partial | no | `requiresRerunForRuleChange` (`src/farmbench/validity/errata.ts:113-118`) and the policy at `:31-42`; no surface |
| Replace only a `harness_error` attempt | no | no | no | `assertReplacementOnlyForHarnessError` (`retention.ts:74-97`); `season/manager.ts:278-310`; no surface |
| Original seed and evidence retained | no | no | no | replacement chain `retention.ts:99-111`; annotations `season/reports.ts:400-430`; not served |
| Reports and release consult the rules | no | partial | no | `release-evidence.ts:27-33` names V3 not published; no per-consumer wiring panel |
| Advisory rule labelled, not shown as pass | no | partial | partial | release panel renders not-evaluated (`release-panel.tsx:18-33`); runs table prints the raw class |
| Explicit outcome including "not recorded" | no | partial | partial | `protocol.ts:639-650`; `RunsScreen.tsx:153-160` raw fallback; `live-output.tsx:124-126` attempts N/M |
| Republish / replacement probes, restore and receipt | no | no | no | nothing in the dashboard |

Legend: yes = the surface shows it today; partial = an adjacent element exists but does not do the job; no = nothing does it. Guided Farm = the `/game` screen and Farm Office desks; Manual = the `/play` forms and the `/runs` evidence views; AI cockpit = the `/ai` job view.

## Gaps

- There is no Errata and retention card. The Integrity desk's tabs are Boundaries, Records, Money and Lens (`integrity-desk.tsx:1346-1352`), and none of them reads an archive era or an attempt outcome.
- `release-evidence.ts:27-33` states the situation exactly: "errata and retention are season-archive authority and no dashboard route projects them". The release panel renders it as one not-published row (`release-panel.tsx:248-266`), which is honest but is the whole story today.
- Hashes reach the client but undressed: `redact.ts:18-36` whitelists `rulesHash`, `scoringHash` and `rulesetId` into the provenance view, and `evidence-card.tsx:801-810` prints `titleCase(key)` beside the raw mono value - no first/last-four truncation, no copy, no old/new pair, no era.
- The human session's provenance hard-codes `rulesetId: 'realism_v1'` and derives `rulesHash` from `{rulesetId, engine: ENGINE_VERSION}` (`src/_elysia/app/src/sessions/manager.ts:1235-1245`), so a "standard" run cannot be told apart by label; the hash is the only evidence.
- `SeasonDetail.attemptsList` is served (`protocol.ts:639-663`, `routes/seasons.ts:176`) but no page renders seasons: the Astro pages are ai, compare, dev, game, index, play, runs and settings, and only `api/client.ts:221-234` knows the endpoints.
- `failureClass` is printed raw in the runs table (`RunsScreen.tsx:156-158`); it never reads "harness error - replaceable" or "provider failure - not replaceable", and the fallback "not recorded" is a parenthetical rather than a state.
- Nothing shows that only harness errors are replaceable, the retained seed, or the replacement chain. The guard exists (`retention.ts:74-97`, `season/manager.ts:286-289`) and is enforced silently.
- The errata register (`errata.ts:18-29`) is not served at all; the season report's errata annotations (`season/reports.ts:400-430`, wired at `season/cli.ts:269-277`) never reach the dashboard.
- No advisory label separates an E3 corrected reading (no rerun, `errata.ts:44-62`) from a rule change that requires a rerun - the distinction a student is most likely to get wrong.
- There is no freshness receipt, no probe banner and no restore.

## Proposed UX

- **Integrity desk, an Errata tab that appears only once the run has archived evidence** (otherwise the card sits at the top of Records with its empty state). Progressive disclosure rather than a permanent fifth tab.
- **Freshness card:** "Rules `7f2a…91cd` (copy) · Scoring `c41e…08ab` (copy)" and a state chip `current`, `stale` or `rerun required`, plus "evidence age 12 days". When drift exists, both eras are paired: "Rules `7f2a…91cd` → `9c1b…40ef` (changed)".
- **Drift panel:** the changed hash, both values and the consequence in the authority's own words - "This rule change requires fresh runs. Errata cannot stand in for a rerun." - with the affected evidence named.
- **Retention list:** one row per attempt keyed by outcome and seed, "harness error · seed 41", with the run id secondary. Chips: `replaceable` or `not replaceable - provider failure`, the retained evidence reference and the original seed. A replaced pair is two linked rows with an arrow, never one row overwritten.
- **Replacement probe card:** the attempt, the expected outcome ("rejected") and what acceptance would mean ("a finding"). Replace is disabled for a provider failure with the reason written on the row, not hidden in a tooltip.
- **Republish probe:** fixed to the pre-change evidence, hashes read-only and copyable, and the expected refusal stated before the action.
- **Wiring panel:** three rows - Leaderboard, Season report, Release - each `consults`, `not consulted` or `not measured`, never a generic checkmark.
- **Restore banner** after any probe, and a receipt that keeps the rule hash, the evidence era and the retained seed side by side until dismissed.
- **Primary flow:** (1) notice the freshness chip; (2) open provenance and see which hash changed; (3) run the republish probe and read the refusal; (4) open retention and spot the harness failure; (5) replace it and confirm the original is still there; (6) try a provider failure and read the rejection; (7) check wiring; (8) restore and file a finding if stale evidence was accepted.
- **Manual:** the runs table keeps outcome and class but gets plain-language labels and a detail drawer. **AI cockpit:** one line in the job detail - rule hash used, retained seed, replacement - and nothing more.

## Data and server needs

- A new read-only Elysia route, e.g. `GET /api/runs/:runRef/errata`, projecting the season archive: rule and scoring hash with their era, evidence age, per-attempt outcome/seed/replaceable/retained evidence/replacement links, the errata register entries affecting this run, and wiring per consumer.
- Protocol views: `ErrataRetentionView`, `RetentionAttemptView`, `DriftView`, `WiringRowView`; hashes as full copyable strings, `outcome: 'harness_error' | 'provider_failure' | 'not_recorded'`.
- The register and policy already exist (`errata.ts:18-42`), and the replacement guard already exists (`retention.ts`, `season/manager.ts`); the route only reads them.
- No write endpoint from the game. Replacement is season-manager authority; if a probe endpoint is added it must operate on a copy and return the diff.
- The runs list already carries `failureClass` (`protocol.ts:166`), so the plain-language row label needs no new field.

## Accessibility

- Keyboard path: freshness card, retention rows, probe dialogs; focus returns to the originating row after restore.
- Current, stale, rerun-required, replaceable and rejected are icon + word, never colour alone.
- Hashes use tabular monospace in 8-character groups (the `groupedHash` pattern at `src/_astro/src/components/game/lens-library.tsx:43-46`); the copy button copies the full value.
- Long hashes wrap under their labels at 360 px, retention rows stack with no horizontal scroll, and Replace/Restore are 44 px.
- Reduced motion: no stamp animation on a stale mark; the state change is textual and immediate.
- First-use tooltips for "errata", "retention", "harness error" and "provider failure", reusing the glossary dialog.
- Axe clean with the probe dialog open; an attempt's accessible name includes its outcome word, and "stale" is never only an amber badge.

## Player mental model and learnability

- **Prerequisites:** evidence belongs to the rules that produced it; an erratum corrects a reading; a rerun produces new evidence; only a harness failure is replaceable.
- **Likely misconception:** "errata can fix old evidence" and "any failed attempt can be replaced". Neither is true, and the E3 no-rerun path makes the first one especially plausible.
- **First success:** change a hash and see the evidence marked stale with a rerun requirement, then see a provider failure refuse replacement.
- **Teaching order:** provenance, drift, rerun, retention, replacement, wiring.
- **Safe practice:** both probes are labelled, run on a copy and are reversible; no archive entry is overwritten.

## Usability risks

- **Stale evidence looks current** - prevention: the era chip sits beside the hash; recovery: rerun.
- **A provider failure is replaced** - prevention: the outcome label and a disabled Replace with the visible reason; recovery: file a finding.
- **A replacement drops the original seed** - prevention: two linked rows shown before and after; recovery: a finding can cite both.
- **Drift is detected but never consulted** - prevention: the wiring panel names each consumer; recovery: file a finding.
- **A long hash is truncated so two eras look identical** - prevention: first and last four characters plus a full copy, old and new paired; recovery: copy the full hash.
- **An E3 erratum is read as a rerun** - prevention: "corrected reading · no rerun" on the register row; recovery: open the register entry.

## Emotional experience and pacing

- **Before:** skepticism - an archive entry is only as good as the rules it ran under.
- **During:** diligence, with a curator's care as hashes and outcomes are checked.
- **After:** confidence when stale evidence is refused; concern when the archive let it through.
- **Peak and ending:** the peak is stale evidence refused at release; the ending is fresh evidence or a filed finding.

## Juice and feedback moments

- **Evidence is current** (level 1): the card settles with its rule hash; reduced motion: instant settle; sound: none.
- **Stale evidence is refused** (level 2): a calm amber card naming the rule change; reduced motion: static card; sound: one low note, opt-in.
- **A fresh bundle is released** (level 3): a static stamp with the current hash; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see rule hashes, or only "evidence is stale"?
- What counts as a rule change - only the hashes, or also catalog and calibration edits?
- Should an erratum ever publish without a rerun, and with what warning?
- How long is replaced evidence retained - one replacement, or the whole chain?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A changed `rulesHash` or `scoringHash` marks evidence stale and requires a rerun.
- [ ] A `provider_failure` attempt cannot be replaced; a `harness_error` can, with its original seed and evidence retained.
- [ ] Reports and release consult drift, rerun and replacement rules, or show "not consulted".
- [ ] Stale evidence cannot be published.
- [ ] An unrecognized outcome shows "not recorded" and is not replaceable.
- [ ] No raw hash, attempt id or outcome code appears without a plain-language label.
- [ ] Replace is disabled with a visible reason for `provider_failure` and enabled only for `harness_error`.
- [ ] The freshness state and changed hash are visible before the republish probe, and the receipt keeps them after.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test replaces a harness error and asserts the original seed and evidence reference are still present.

## Core dependencies (out of scope)

- Rule-change detection, the rerun requirement and the retention assertions are validity authority (`src/farmbench/validity/errata.ts`, `retention.ts`).
- Replacing a harness-failed attempt is season-manager authority (`src/farmbench/season/manager.ts`); the UI displays the swap and the retained original.
- Reports and the release workflow consume these rules; the UI shows whether they do and what they decided.
- Projecting the season archive onto the dashboard is server work; without it the UI can only name the absence.
