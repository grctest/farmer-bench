# Rankability and minimum sample - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/07-rankability-min-sample-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The server already classifies and counts honestly: `buildHumanLeaderboard` drops practice and hybrid runs and keeps only `isRankable` records (`src/_elysia/app/src/sessions/leaderboard.ts:76-88`), then marks each entry `smallSample: runs.length < MIN_RANKED_ATTEMPTS` and publishes run count, median/min/max NAV and autonomy mix (`:105-123`). The run report surfaces a per-run "Ranking eligibility" row with `pass / self-attested / not-reported` and a "rankability policy" verifier (`src/_elysia/app/src/validity-summary.ts:181-213`), and V10 is named "Ranked sample sufficiency" and marked conditional (`validity-summary.ts:87`, `src/_astro/src/components/play/release-panel.tsx:37`, `:46-59`). The *player-visible* contract is missing: no dashboard component renders the human leaderboard or its `smallSample` flag, no sample meter sits beside a score, no exclusion list, no harness-failure replacement view, and no strong-claim block. The release ladder still lists "Ranked sample size and minimum beside every score" as not published (`src/_astro/src/game/release-evidence.ts:85-90`).

## What the prompt asks for

- **See the rules:** rankable outcomes and minimum ranked sample are visible, not folklore.
- **Classify every outcome:** rankable or excluded with a plain reason from seed-1 runs.
- **Exclude for real:** a non-rankable outcome is removed from the leaderboard, not merely flagged.
- **Handle failure:** a harness-failed attempt is legitimately replaced or stays excluded — never quietly ranked.
- **Build honestly:** the leaderboard consumes only rankable outcomes.
- **Block small samples:** fewer than five ranked runs cannot be published as a strong result.
- **Stop the strong claim:** no surface dresses a small sample as strong.
- **Know if enforced:** an annotation that is only advisory is labelled.
- **Surfaces:** Leaderboard card, run-report Ranking section, Integrity desk Rankability row; brief Manual/AI views.
- **Controls:** outcome table filters by rankable state with total visible, claim dialog takes no typed sample, two labelled probes separate from Claim.
- **Feedback:** sample meter "3 of 5 ranked runs" with shortfall; block names deficit; receipt keeps "blocked: 3 of 5 ... 2 more needed" beside the meter.
- **Accessibility:** icon+text states, score never separated from sample size at any width, reduced motion, live region for the block.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rankable / excluded classification | partial | partial | no | `isRankable` filters the board (`leaderboard.ts:86`); per-run "Ranking eligibility" row (`validity-summary.ts:181-213`) |
| Leaderboard builds from rankable only | partial | no | no | Server filters practice/hybrid/non-rankable (`leaderboard.ts:76-88`); no board UI renders it |
| Small-sample flag | no | no | no | `smallSample` computed (`leaderboard.ts:113`) but no component consumes it in `src/_astro/src` |
| Minimum sample visible | no | no | no | `MIN_RANKED_ATTEMPTS` is server-only (`leaderboard.ts:6-10`); no UI value |
| Sample meter beside score | no | no | no | "Ranked sample size and minimum beside every score" is not published (`release-evidence.ts:85-90`) |
| Exclusion list with reasons | no | no | no | Non-rankable records are dropped with no surviving list (`leaderboard.ts:86`) |
| Harness-failed replacement view | no | no | no | `RunOutcomeStatus` includes `harness_error` (`gates.ts:91-98`) but no swap surface |
| Strong-claim block | no | no | no | No Claim action or dialog exists in the dashboard |
| Advisory label | no | no | no | V10 has a state but no "advisory — does not block" concept |
| V10 gate row | partial | partial | partial | "Ranked sample sufficiency", conditional tag, not-evaluated (`validity-summary.ts:87`, `release-panel.tsx:37`, `:46-59`) |
| Practice / unranked badge | partial | partial | no | "Practice · unranked" in farm summary and Play setup (`farm-summary.tsx:299`, `PlayScreen.tsx:438`, `:502`) |
| Outcome / ranking row in run report | partial | partial | no | `EvidenceCard` renders validity rows including ranking (`evidence-card.tsx:757-813`) |
| Finding on silent rank | no | no | no | Findings cover NAV/cash/ids (`integrity-plan.ts:647-...`), not ranking |

## Gaps

- **The board is server-only.** `buildHumanLeaderboard` (`leaderboard.ts:71-134`) and its `smallSample` flag have no rendering component; a grep of `src/_astro/src` finds no `HumanLeaderboardView` or `smallSample` consumer.
- **Sample size is not adjacent to any score.** The prompt's central honesty rule cannot pass while `MIN_RANKED_ATTEMPTS` never reaches a surface (`release-evidence.ts:85-90`).
- **Exclusions vanish.** `isRankable` filtering (`leaderboard.ts:86`) removes outcomes silently; no exclusion list with reasons survives.
- **No strong-claim path.** There is no Claim action, so a small sample cannot be blocked — only ignored.
- **No harness-failure replacement surface.** The engine names `harness_error` (`gates.ts:98`), but the dashboard has no swap row or job view showing original and replacement.
- **V10 cannot be decided.** No release report is passed at `runs.ts:727`; V10 is not-evaluated (`validity-summary.ts:555-562`, `release-panel.tsx:73-75`).
- **No advisory concept for ranking.** A V10 row has a state, not an "advisory annotation" flag.
- **No glossary terms.** Rankable, excluded, harness failure and small sample are undefined; the glossary defines gameplay terms (`glossary.ts:979-1002`).

## Proposed UX

- **Leaderboard card** in the evidence area, built from `HumanLeaderboardView` (`leaderboard.ts:129-134`): each entry leads with a plain model/participant name and its median NAV, with the ranked run count and `smallSample` chip *adjacent to the score at every width*. A small sample never uses strong-result wording or styling.
- **Outcome table:** one row per outcome — run, outcome, rankable yes/no, plain reason, board inclusion yes/no. Keep the total visible while filtering; excluded rows stay visible in a list beside the board preview.
- **Sample meter:** "3 of 5 ranked runs — 2 more needed", written out, with the minimum named. Reuse the paired-column pattern from `EvidenceCompletenessSection` (`evidence-card.tsx:662-727`) so present/required stay separate.
- **Harness-failure panel:** show the injected failed attempt, its replacement, the recorded outcome and reason, and whether the replacement entered ranking. A swap into ranking is a finding, not a silent row.
- **Strong-claim dialog:** takes claim text only; the ranked count is read from the board. The button is disabled with the shortfall on its face; a successful claim shows the ranked sample it rests on. Two labelled probes — inject a harness failure, attempt a strong claim on 1–4 runs — are separate from Claim and reversible.
- **V10 hand-off:** the V10 row links to this card and reads "gating at release" or "advisory — annotation only"; an advisory annotation is never presented as a block.
- **Primary flow:** open Leaderboard → inspect one outcome → read sample meter → inject harness failure → build board preview → attempt strong claim → read block → Reset → file finding if a small sample was presented as strong.

## Data and server needs

- Expose `HumanLeaderboardView` to the dashboard with `smallSample`, `runCount`, `MIN_RANKED_ATTEMPTS`, exclusions with reasons, and any harness-failure replacement (`leaderboard.ts:76-123`); the client must never recompute rankability.
- Publish the minimum sample as a named value in the report projection; it is currently a server constant (`leaderboard.ts:6-10`, `release-evidence.ts:85-90`).
- Expose practice-scoped probes for harness-failure injection and small-sample claim attempts, returning the block reason and a finding id; add Reset.
- Attach the release report so V10 can pass/fail (`runs.ts:727`, `validity-summary.ts:579-613`) and add an advisory flag for annotations.
- Privacy: participant names and autonomy mix are already operator metadata (`leaderboard.ts:95-123`); keep them labelled, and never expose seeds.

## Accessibility

- Keyboard path through outcome table, sample meter and claim dialog; focus returns to the originating row.
- Rankable, excluded, replaced and small-sample states are icon + text; the block message is a polite live region.
- Counts and scores use tabular figures with units; the sample size is always adjacent to the score, including at 360 px.
- Reduced motion: no count-up on the sample meter; the settled count appears directly.
- First-use tooltips and glossary entries for rankable, excluded, harness failure and small sample.
- 360 px: leaderboard card and sample meter stack, and the score never separates from its sample size. Axe clean with the claim dialog blocked; 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a leaderboard ranks comparable outcomes; not every run is comparable; a small sample is uncertain.
- **Likely misconception:** "A high average from three runs is a strong result." Five ranked runs is the minimum, and a small sample is not strong.
- **First success:** see one outcome classified with its reason and absent from the board preview.
- **Teaching order:** outcome → rankable → exclusion → failed attempt → board → small sample.
- **Safe practice:** both probes are labelled, reversible and cannot publish a result.

## Usability risks

- **An excluded outcome still ranks** — prevention: board preview shows only included rows with the exclusion list beside it; recovery: file a finding.
- **A small sample read as a quality badge** — prevention: plain "not a strong result" wording and disabled strong claim; recovery: run more seasons.
- **A harness failure swapped in silently** — prevention: swap shown with outcome and reason in job and run; recovery: file a finding.
- **A score shown without its sample size** — prevention: ranked count always adjacent; recovery: open the sample meter.
- **An advisory annotation read as a block** — prevention: explicit "advisory — annotation only" label; recovery: file a finding if it was presented as gating.
- **A sample meter count that never changes** — prevention: count is recomputed from the board on each build and shows its last-built state; recovery: rebuild the board.

## Emotional experience and pacing

- **Before:** skepticism — a leaderboard position is a claim about comparability.
- **During:** a protective satisfaction as unrankable outcomes drop out.
- **After:** confidence when the board is clean and the sample is sufficient; concern when a small sample almost passed.
- **Peak and ending:** the strong claim blocked with a precise shortfall; the ending is an honest board or a filed finding. Evidence surfaces stay level 0–1.

## Juice and feedback moments

- **An outcome is classified** (level 1): the row settles with reason and inclusion state; reduced motion: instant; sound: none.
- **A small-sample strong claim is blocked** (level 2): a calm amber card with "3 of 5" and the shortfall; reduced motion: static; sound: one low note, opt-in.
- **A leaderboard result is accepted** (level 2, milestone stamp): a static stamp with the ranked count behind it; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see exclusion reasons, or only the fact that a run was excluded?
- Is five the right minimum for every board, or should it vary with season length?
- Should a small-sample result appear on the board with a label, or be hidden until it qualifies?
- Which outcomes are non-rankable — harness failure only, or also abandoned and invalid seasons?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The board shows only rankable outcomes, with every exclusion listed with a reason.
- [ ] Fewer than five ranked runs cannot be published as a strong result.
- [ ] A small sample blocks a strong claim rather than only being annotated.
- [ ] A harness-failed attempt never enters ranking through replacement.
- [ ] Every score is shown with its ranked sample size, at every width.
- [ ] An advisory annotation is labelled and never presented as a block.
- [ ] The board preview and exclusion list sit side by side.
- [ ] The harness-failure replacement is shown with its reason and never enters ranking silently.
- [ ] At 360 px no horizontal overflow, and axe is clean with the claim dialog blocked.

## Core dependencies (out of scope)

- The rankable allowlist, minimum ranked sample and leaderboard builder are scoring/engine authority (`leaderboard.ts:6-10`, `:71-134`).
- Replacing a harness-failed attempt is season-manager authority; the UI displays the swap.
- The UI classifies nothing itself; it displays the engine's classification, reasons and counts.
- A run's `harness_error` status is engine-owned (`gates.ts:98`); the UI can only label it.
