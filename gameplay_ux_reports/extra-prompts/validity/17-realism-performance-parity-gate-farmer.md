# Realism performance parity gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/17-realism-performance-parity-gate-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every cited symbol was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the engine writes a `realism_v1` ruleset id into manifests, and the release evidence list explicitly names realism parity (standard-vs-realism hash and NAV, worker equivalence, p95 budget cases) as not published, while run detail and Compare print the raw ruleset id. But there is no parity card, no hash/NAV comparison, no worker-mode verdict, no budget-case table and no profile artifact panel. Newly noted this run: `run-manifest.ts:95` writes `rulesetId: 'realism_v1'` into every manifest and `RunDetail.tsx:367` prints it verbatim as "Ruleset", so the raw id is present on a player surface without the plain-language explanation the acceptance criteria require; `release-evidence.ts:50-55` names the missing comparison but says a committed ruleset-parity check "does not exist yet".

## What the prompt asks for

- Prove ruleset parity: enabling zones and grid leaves `standard`'s hash and opening/final NAV unchanged.
- Prove worker equivalence: `workers: 0` and `workers: 1` produce bit-identical state.
- Cover budgets and p95 baselines for realism-heavy labelled cases; unlabelled cases are skipped, never invented.
- Flag a regression when realism domains activate.
- Keep a profile artifact with platform/CPU metadata, before/after p95 and a hash-parity proof.
- Refuse a budget met by dropping a constraint; that is a finding, not a pass.
- Show hash parity and NAV parity side by side; a matching NAV with a changed hash is still a failure.
- Keep comparisons read-only: no gate weakened and no golden file edited.
- Explain `standard` / `realism_v1`, `sharded`, `inline` and `p95` on first use; carry units and currency on NAV.
- Stack the parity card and case table at 360 px with copyable hashes.

## Current UX support

Legend: yes = rendered end to end; partial = a raw value or not-published note exists; no = nothing reaches the screen. This is an evidence view; juice 0.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Realism parity card | no | no | no | No parity section in `evidence-card.tsx:739-813` or `release-panel.tsx:143-328` |
| Standard vs realism hash / NAV side by side | no | no | no | `release-evidence.ts:50-55` names it as not published; no view model |
| Worker-mode bit-identical verdict | no | no | no | No `workers: 0/1` projection in `src/_astro` |
| Labelled case table with budget / p95 before-after | no | no | no | `performance.ts:816-857` can compare p95; no case table in the UI |
| "Skipped - no label" for unlabelled cases | partial | no | no | Generic `not-evaluated` state exists (`evidence-card.tsx:9-16`); no case-specific "no label" |
| Regression state with active domains | no | no | no | No regression panel |
| Profile artifact with platform/CPU metadata | no | no | no | Engine documents metadata (`performance.ts:513`); no artifact panel or route |
| Silent-success banner (constraint disabled) | no | no | no | No such banner anywhere |
| Release result / receipt with both hashes | no | no | no | `ReleasePanel` shows V1-V13 rows (`release-panel.tsx:177-211`), not a release-command result |
| Raw ruleset id on a player surface | no | n/a | no | `Ruleset: detail.manifest.rulesetId` (`RunDetail.tsx:367`), Compare prints `rulesetId` (`CompareScreen.tsx:148-149,242`) - present but unexplained |
| "Not published" entry naming realism parity | no | no | partial | `release-evidence.ts:50-55`, rendered muted in `release-panel.tsx:257-267` |
| Keyboard / 360 px / axe-clean on artifact panel | n/a | n/a | n/a | No artifact dialog exists to audit |

## Gaps

- **No parity projection.** The release evidence list names exactly what is missing - "standard-versus-realism hash and NAV, worker equivalence and p95 budget cases" - and gives the reason that bench artifacts exist on disk but no route serves them and "a committed ruleset-parity check does not exist yet" (`release-evidence.ts:50-55`). `EvidenceCard` and `ReleasePanel` do not extend beyond that line.
- **The ruleset id is raw and unexplained.** `RunDetail.tsx:367` prints `Ruleset: realism_v1` directly from the manifest, and `CompareScreen.tsx:148-149,242` prints raw ids; `run-manifest.ts:95` is the source. There is no tooltip, plain name or "optional ruleset" explanation.
- **No hash/NAV pairing.** The prompt's central rule - a matching NAV with a changed hash is a failure - has no surface: neither hash nor NAV appears in a comparison row.
- **Worker equivalence is invisible.** The engine has inline/sharded close paths (`season/cli.ts`, run provenance), but no view shows `workers: 0` and `workers: 1` hashes or a bit-identical verdict.
- **Budget cases have no table.** `PERFORMANCE_BUDGETS` maps six labels (`performance.ts:39-55`) and `compareProfileToBaseline` produces per-label deltas (`performance.ts:816-857`), but no case row binds them to realism domains.
- **No artifact panel.** Platform, CPU, heap delta and before/after p95 are engine facts (`performance.ts:513`); the dashboard prints none of them.
- **No silent-success detection.** Nothing shows which constraints were active when a budget passed, so "passed by dropping a constraint" cannot be filed.
- **Wiring is a constant.** `validity-summary.ts:513-518` asserts one wiring step; there is no realism entry among release consumers.

## Proposed UX

Add a Realism parity card to the run report's Report tab and a row to the release panel; reuse **EvidenceDrawer**, **Badge**, the table/caption pattern from `evidence-card.tsx:662-727`, and the finding/receipt vocabulary. No new desk.

- **Parity card** header: `Realism · parity / changed / not compared`, with the seed (whole number, defaulted to the current run) and a bounded two-option ruleset picker: `standard` and `realism_v1`, each explained on first use ("standard is the canonical ruleset; realism_v1 adds zones and grid").
- **Parity rows**: two side-by-side rows with equal weight - `Hash` and `NAV` - each showing `standard` and `realism_v1` values, with currency and unit on NAV. A matching NAV with a changed hash is amber with "NAV agrees but the state hash changed - parity failure".
- **Worker equivalence panel**: `workers: 0` hash, `workers: 1` hash and a `bit-identical` / `different` word verdict, both rows locked to the same seed shown on each.
- **Case table**: labelled case, realism domains active, budget (ms), p95 before / after, and state `covered` / `not covered` / `skipped - no label`. Unlabelled cases are pinned to the top with no invented number.
- **Regression panel**: the case, the budget or baseline crossed, and whether realism domains were active.
- **Profile artifact panel**: platform, CPU, before/after p95 and a `hash-parity proof attached` / `missing` chip. Hashes are copyable and wrap visually.
- **Silent-success banner**: "This budget passes with a constraint disabled - that is not an optimisation." with the case linked and a `File finding` action.
- **Release result / receipt**: both hashes, both NAV values and the profile metadata, retained until dismissed. Comparisons are read-only; no gate is weakened and no golden file path is editable.

Primary flow: Runs → run detail → Report → Realism parity card → Compare rulesets → Compare worker modes → open a case → inspect the artifact → `File finding` or release.

## Data and server needs

- Publish a `realism` view on `RunReportView`: ruleset ids with plain names, canonical hash and opening/final NAV for both rulesets, worker-mode hashes with a bit-identical verdict, labelled case rows with budget/baseline/p95 before-after and coverage state, and profile metadata.
- Add a read-only compare route that runs `standard` and `realism_v1` at one seed on copies and returns hashes and NAV; never write a golden file or weaken a gate.
- Add a plain-name mapping for `realism_v1` and a tooltip for `standard`, `sharded`, `inline` and `p95`; replace the raw `Ruleset` row (`RunDetail.tsx:367`) with the mapped name plus copyable id.
- Expose which realism domains and constraints were active for each case so silent success is detectable.
- Redaction: hashes are digests, copyable; NAV carries currency and unit; cases are labelled, not file paths; comparisons are read-only and unranked.

## Accessibility

- Keyboard path through the case table and artifact panel; focus returns to the originating row on close.
- States are icon + text: `identical`, `changed`, `covered`, `skipped`, `regressed`. Words appear in the accessible name.
- Times are milliseconds with tabular figures; hashes and NAV values are copyable; tables are the alternative to any chart.
- Reduced motion: no animated comparison bars; values change directly.
- Tooltips on first use for "ruleset", "parity", "sharded", "inline" and "p95".
- 360 px: parity card and case table stack with no horizontal scroll; hashes wrap visually but copy in full; comparison controls are 44 px.
- Axe clean with the artifact panel open; NAV values carry currency and unit.

## Player mental model and learnability

- **Prerequisites:** realism is an optional ruleset; `standard` must stay identical; a sharded path must equal the inline path; a budget is a ceiling.
- **Likely misconception:** "if the run completes, parity holds" or "a passing budget means optimisation." Completing is not equal state - compare hashes and NAV - and a budget can pass by dropping a constraint.
- **First success:** compare `standard` and `realism_v1` at one seed and see identical hashes and NAV.
- **Teaching order:** parity → worker equivalence → budget coverage → regression → artifact.
- **Safe practice:** comparisons are read-only; no gate is weakened and no golden file edited.

## Usability risks

- **A changed hash hides behind a matching NAV** - prevention: both fields shown side by side with equal weight; recovery: open the ruleset diff.
- **A budget passes by dropping a constraint** - prevention: the profile shows active domains and enabled constraints; recovery: file a finding.
- **An unlabelled case gets an invented number** - prevention: a distinct `skipped - no label` state; recovery: file a finding.
- **`workers: 0` reads as "no worry"** - prevention: both paths' hashes shown with a bit-identical verdict; recovery: compare again.
- **A matching NAV hides a changed hash above the fold** - prevention: both parity rows shown together; recovery: open the ruleset diff.
- **The two worker modes run against different seeds** - prevention: show the seed on both rows and lock it during comparison; recovery: rerun from the case row.

## Emotional experience and pacing

- **Before:** skepticism - realism sounds free until the hash moves.
- **During:** diligence, a craftsman's care comparing two worlds that should be the same underneath.
- **After:** confidence when hashes and NAV agree inside budget; sharp concern when they do not.
- **Peak and ending:** the peak is catching a hash change or a constraint-dropped budget; the ending is a proven parity profile or a filed finding.
- **Feeling to remove:** the unexplained `realism_v1` string presented as if it were a result (`RunDetail.tsx:367`).

## Juice and feedback moments

Evidence view - level 0 ledger; level 1 for case controls only.

- **Hashes and NAV match** (level 0): parity rows settle to identical; reduced motion: instant; sound: none.
- **Parity break or regression** (level 1): a calm amber card with both values and the case; reduced motion: static card; sound: one low note, opt-in, visual twin always present.
- **Realism profile accepted at release** (level 1): a static stamp with the seed and both hashes; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see realism parity, or only operators and researchers?
- How much realism is enough before the performance cost is worth it?
- Must bit-identical state hold forever, or is a documented, bounded difference acceptable?
- What metadata makes a profile comparable across machines?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The standard hash and opening/final NAV are identical with and without realism.
- [ ] `workers: 0` and `workers: 1` produce bit-identical state.
- [ ] Every labelled realism case has a budget and baseline; unlabelled cases show "skipped - no label".
- [ ] A regression is flagged when realism domains activate.
- [ ] The profile artifact carries platform/CPU metadata, before/after p95 and a hash-parity proof.
- [ ] A budget that passes only with a constraint disabled is a finding, never success.
- [ ] No raw ruleset id, hash or JSON appears without a plain name; `standard` and `realism_v1` are explained on first use.
- [ ] NAV values carry currency and unit, p95 is in milliseconds, and comparison controls are bounded and defaulted to the current run.
- [ ] The parity card shows hash and NAV side by side before release, and the receipt keeps both after.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the artifact panel open.
- [ ] A test flips one realism domain and asserts a hash change is reported even when NAV matches.

## Core dependencies (out of scope)

- Performance budgets, measurement and profile comparison are validity authority (`performance.ts:39-55,759-857`).
- The sharded and inline close paths are engine authority and must remain equivalent; the UI displays their state hashes only (`run-manifest.ts:95`, `RunDetail.tsx:367`).
- Realism zones and grid are engine authority; the UI displays NAV and hashes rather than recomputing them (`release-evidence.ts:50-55`).
- Whether a committed ruleset-parity check exists is validity authority; the UI displays the check it receives and does not invent one.
