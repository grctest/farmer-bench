# Performance budget gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/14-performance-budget-gate-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every cited symbol was relocated this run; older line numbers are retired.

## Verdict

Not supported - performance budgets, a committed baseline, a warmup/median/p95 methodology and a fail-closed comparison all exist in validity authority, but no dashboard surface projects any of it. The release evidence list does not even carry a performance "not published" row, and the Baselines card on the report is about operator NAV/hash baselines, not performance p95. Newly noted this run: `PERFORMANCE_BUDGETS` defines six named wall-clock labels (`tick`, `observation`, `dispatch_round`, `provider_day`, `catalog_load`, `scoring`), and `compareProfileToBaseline` reports per-label `deltaMs` and `exceeded`/`within` state - none of which has a view model or route.

## What the prompt asks for

- See every labelled budget and the committed baseline it is compared against.
- Exercise every label; no label may be skipped silently.
- Check warmup and median elapsed time against the budget, with a clear pass state.
- Compare p95 against the committed tolerance, not only the median.
- Probe a breach by inflating one p95 past tolerance and see the failure reported.
- Turn calibration band dispositions into a publish decision, not a report line.
- Wire performance/calibration into the validity report or release workflow.
- Label an advisory profile as advisory, never as a passing gate.
- Show times in milliseconds with tabular figures and plain-language headers.
- Stack the budget table at 360 px and keep the probe reversible and 44 px.

## Current UX support

Legend: yes = rendered end to end; partial = a generic state or label exists; no = nothing reaches the screen. This is an evidence view; juice 0.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Performance card / section | no | no | no | No `performance` section in `evidence-card.tsx:739-813` or `release-panel.tsx:143-328` |
| Named budget table with warmup/median/p95 | no | no | no | `PERFORMANCE_BUDGETS` labels six budgets (`performance.ts:39-55`); no view model projects them |
| Committed baseline per label | no | no | no | `compareProfileToBaseline` returns `expectedP95Ms`, `deltaMs`, `state` (`performance.ts:816-857`); no route serves it |
| "Not exercised" / "no baseline" states | partial | no | no | Generic `not-reported` / `not-evaluated` states exist (`evidence-card.tsx:9-16`); no performance-specific state |
| p95 above tolerance reported as failure | no | no | no | `performance.ts:759-814` builds failure strings; they are CLI output only |
| Breach probe with both values | no | no | no | No probe concept in `src/_astro/src/components/play` |
| Calibration disposition as publish decision | no | no | no | Calibration verdict lives in validity code; the release ladder has a V8 row (`validity-summary.ts:105`) that is `not-evaluated` |
| Release wiring (profile vs gate) | no | no | no | Only the static completeness claim (`validity-summary.ts:513-518`); nothing names a performance consumer |
| Advisory profile labelled | no | no | no | No profile surface exists to label |
| "Not published" entry naming performance | no | no | no | `NOT_PUBLISHED_RELEASE_EVIDENCE` (`release-evidence.ts:20-130`) has V4-baselines and V5-realism-parity but **no performance entry** |
| Millisecond values, tabular figures | no | no | no | `BaselineSection` prints cents/hashes (`evidence-card.tsx:445-460`), not milliseconds |
| Keyboard / 360 px / axe-clean on probe | n/a | n/a | n/a | No probe dialog exists to audit |

## Gaps

- **There is no performance surface at all.** `EvidenceCard` renders validity rows, completeness, security, baselines and catalog provenance (`evidence-card.tsx:739-813`); `ReleasePanel` renders V1-V13, run artifacts and "not in this run record" (`release-panel.tsx:143-328`). Neither mentions a budget, a profile or a p95.
- **The release evidence list omits performance.** `release-evidence.ts:20-130` names fairness, errata, baselines, reference year, realism parity, exploits, dominance, calibration, security, rankability, scoring, nightly, disclosure and coverage - but not performance budgets or profiles. A player cannot even find the "not published" row that would tell them the data exists.
- **Baselines are a different concept.** `BaselineSection` shows supplied-vs-recomputed NAV and `finalHash` with seed digests (`evidence-card.tsx:467-586`, `validity-summary.ts:457-521`); it is operator-baseline evidence, not a p95 tolerance.
- **Budgets exist but are not projected.** `PERFORMANCE_BUDGETS` has six labels with `maxMs` and descriptions (`performance.ts:39-55`); `RunReportView` has no performance field.
- **Methodology is invisible.** Warmup + median-of-four timing (`performance.ts:84-104`) and p95 percentiles (`performance.ts:250-267`) are engine helpers; no UI explains them, so "p95" would be a raw statistic on any future screen without a plain-language header.
- **Calibration is a gate row with no verdict.** V8 is labelled `simulation calibration` (`validity-summary.ts:105`) but is `not-evaluated` because no release report is attached (`routes/runs.ts:727`, `validity-summary.ts:553-562`). A calibration disposition that lives only in a report cannot be seen.
- **No profile artifact view.** Platform, CPU, heap delta and before/after p95 are documented engine outputs (`performance.ts:513`), but there is no artifact panel and no route.
- **No probe or receipt.** Nothing inflates a p95, compares expected/observed, or persists a breach outcome.

## Proposed UX

Add a Performance card to the run report's Report tab; reuse the **EvidenceCompletenessSection** table pattern (`evidence-card.tsx:611-737`), **EvidenceDrawer**, **Badge** and the probe/receipt vocabulary. No new desk.

- **Performance card** header: `Performance · within budget / exceeded / advisory`, with the baseline version and date as a picker (never a file path). If no profile exists: "No performance profile for this run. Run the suite on a seed-1 season."
- **Budget table**: columns `Label | Budget (ms) | Warmup | Median | p95 (tail) | Tolerance | State`. Plain-language headers - "p95 (tail)" not bare "p95". States: `within`, `exceeded`, `no baseline`, `not exercised`, with "not exercised" and "no baseline" pinned to the top and counted in the summary. A row with no baseline reads "no baseline - cannot compare", never a pass.
- **Baseline panel**: committed baseline id and version, its p95 per label and the delta from this run (`deltaMs`, `performance.ts:854`). Show the baseline version in the receipt.
- **Breach probe** (labelled test): bounded millisecond stepper per label, minimum at tolerance, default current p95 plus one step; the inspected label is preselected and both values are shown side by side. The card states "comparison must fail" and keeps the observed result. It must not silently clamp back to tolerance.
- **Calibration gate row**: the accept/reject disposition beside the bands that drove it, labeled `publish decision`, not a report line.
- **Wiring panel**: separate rows for validity report and release commands, each with `gate` / `advisory` / `not run`. An advisory profile is amber and never shown as a passing gate.
- **Receipt**: per-label failure list, baseline version and calibration disposition, retained until dismissed.

Primary flow: Runs → run detail → Report → Performance card → open a label → Compare against baseline → Breach probe → read the failure → check wiring → `File finding` or `Restore`.

## Data and server needs

- Publish a `performance` view on `RunReportView`: labelled rows with `budgetMs`, `warmupMs`, `medianMs`, `p95Ms`, `toleranceMs`, `state`; a baseline version/id and delta; a calibration disposition; and a wiring list.
- Add a read-only probe route that inflates one label's p95 in a copy and runs `compareProfileToBaseline` (`performance.ts:759-857`), returning expected/observed failure. Never modify a real profile.
- Add a `performance` entry to `NOT_PUBLISHED_RELEASE_EVIDENCE` (`release-evidence.ts:20-130`) so the current state is honest even before a full view exists.
- Expose the profile artifact's platform/CPU metadata and the warmup/median methodology as plain fields, not free text.
- Redaction: baseline ids are version labels, not file paths; the probe is unranked; no machine hostname or credential in the artifact view.

## Accessibility

- Keyboard path through the budget table, baseline picker and probe dialog; focus returns to the originating label.
- States are icon + text: `within`, `exceeded`, `no baseline`, `not exercised`. Colour never carries the state alone.
- Times are milliseconds with tabular figures; the table is the accessible alternative to any chart (`evidence-card.tsx:662-727` pattern).
- Reduced motion: no animated bars; numbers and states change directly.
- Tooltips on first use for "p95", "median", "warmup", "baseline" and "budget".
- 360 px: one card per label (median, p95, budget) with no horizontal scroll; probe stepper buttons are 44 px.
- Axe clean with the probe open; headers read "p95 (tail)", "median" and "budget (ms)" so the accessible name is more than "p95".

## Player mental model and learnability

- **Prerequisites:** a budget is a ceiling; a baseline is a committed reference; p95 is a tail measure; a gate differs from a profile.
- **Likely misconception:** "the profile looks fine, so the release is gated." A profile is advisory unless a gate consumes it.
- **First success:** inflate one p95 and see the baseline comparison fail.
- **Teaching order:** budget → measured samples → baseline → p95 → breach → gate wiring.
- **Safe practice:** inflation is a labelled test on a copy; `Restore` is one action.

## Usability risks

- **A green summary hides an unexercised label** - prevention: every label has a row and a "not exercised" state; recovery: rerun the suite from the row.
- **A profile is mistaken for a gate** - prevention: the wiring panel names each consumer; recovery: file a finding.
- **p95 is misread as the median** - prevention: separate columns with plain-language headers; recovery: open the label's samples.
- **A missing baseline reads as a pass** - prevention: a distinct "no baseline" state (`performance.ts:816-857` can supply it); recovery: file a baseline gap.
- **A "not exercised" row sits below the fold** - prevention: pin such rows to the top and count them in the summary; recovery: rerun from the row.
- **The probe clamps back to tolerance** - prevention: explicitly allow a value above tolerance and display both; recovery: file a finding if comparison still passes.

## Emotional experience and pacing

- **Before:** skepticism - a fast-looking profile is easy to like and easy to over-trust.
- **During:** diligence, a mechanic's satisfaction as each label is checked against its budget.
- **After:** confidence when the breach path is wired; concern when the profile was only filed.
- **Peak and ending:** the peak is an inflated p95 blocking a release; the ending is a gated result or a filed finding.
- **Feeling to remove:** the calm of a run with no performance row at all (`evidence-card.tsx:739-813`).

## Juice and feedback moments

Evidence view - level 0 ledger; level 1 at most for the probe control (UX_LENS mode policy).

- **A budget is within tolerance** (level 0): the row settles with its numbers; reduced motion: instant; sound: none.
- **A breach is reported** (level 1): a calm amber card with the label and both values; reduced motion: static card; sound: one low note, opt-in, visual twin always present.
- **Release accepted with performance gated** (level 1): a static stamp with the baseline version; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see performance budgets, or only operators?
- What tolerance is meaningful for a 365-day season on varied hardware?
- Should performance block every release, or only regressions against the baseline?
- How do we explain p95 to a non-statistician without flattening it into "average"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every budget label shows warmup, median, p95 and its budget or a "not exercised" state.
- [ ] A p95 above the committed tolerance is reported as a failure.
- [ ] A missing baseline shows "no baseline", never pass.
- [ ] A performance or calibration failure is wired into release, or its absence is a finding.
- [ ] An advisory profile is labelled and never shown as a passing gate.
- [ ] No raw label id or baseline path appears without a plain name and a unit.
- [ ] Every time is in milliseconds, bounded, and shown with its budget or a "not exercised" state.
- [ ] The breach probe preselects the inspected label, cannot silently clamp, and keeps both values.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.
- [ ] A test inflates a p95 past tolerance and asserts the comparison reports a failure.

## Core dependencies (out of scope)

- Performance budgets (the six labels and `maxMs`), measurement and profile comparison are validity authority (`performance.ts:39-55,759-857`).
- Calibration band acceptance is validity authority; the UI displays its disposition.
- The release gate consumes performance and calibration verdicts (`gates.ts:477-572`); the UI shows whether it does.
- Hardware metadata collection is validity tooling; the UI shows the fields it receives and invents none.
