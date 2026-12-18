# Crew-development farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/55-crew-development-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The People desk is a real people-development record: worker cards show role, skill, wage, specialty, fatigue band, overtime, no-show probability, morale, certifications, exam attempts/retry day and spend limit, with blocked capabilities and alternatives (`src/_astro/src/components/game/people-desk.tsx:291-483`, `src/_astro/src/game/crew-plan.ts:954-1061`); a crew hierarchy (Owner→Manager→Foreman→Specialist→Crew), a certification ledger, a payroll board with withheld pay, a delegation policy with a plain threshold meaning, and a delegation board with review lanes are all present (`:502-1421`, `src/_astro/src/game/crew-plan.ts:1084-1108`). The hire-market, train, certify and manage-workforce actions exist (`src/_astro/src/game/action-catalog.ts:671-690`, `:1513-1526`). Missing are the dedicated Worker record tabs, a spend-authority dollar slider with a worked example, three separate quality/reliability/review scores with sample sizes and "provisional", and a failed-exam result card with retry date. Skill factors, exam seeding, grading, wage/withholding and duty materialization are engine truth.

## What the prompt asks for

- See each worker as a record: role, skill, certifications, specialty, spend limit, standing duties and three rolling scores with sample sizes.
- Assign specialties from a closed list with skill floors and a clear rejection path when the floor is not met.
- Train and certify: paid skill gain, seeded exam outcomes and named safety certificates that gate dangerous work.
- Set spend authority in dollars that delegation checks, with an approval path above it.
- Build rosters: standing duties, rounds and gaps that materialize on the farm.
- Read scores: quality, reliability and review discipline separate, with a failed review carrying a pay consequence.
- Reconcile the season: hiring, training, certification, wages, withholding, incidents and output to NAV.
- Deal visible before commitment: fee, expected gain, exam odds, work unlocked, wage over season and approval consequences.
- In-dialog receipt with skill/score delta, fee/withheld pay, work unlocked and next exam date, "Do another".
- Accessibility: keyboard People→tabs→training→dialog, non-color scores/units, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Worker record (role, skill, certs, specialty, spend limit) | partial | partial | no | Worker card shows all as flat fields; no tabbed record (`src/_astro/src/components/game/people-desk.tsx:291-483`). |
| Hire market with candidates | partial | yes | no | `hire_market` action; no candidate cards with skill/reliability/wage (`src/_astro/src/game/action-catalog.ts:1513-1518`). |
| Specialty with skill floor + rejection/gap | partial | yes | no | `manage_workforce` action; blocked capabilities + alternatives shown, no floor/gap on assignment (`src/_astro/src/game/action-catalog.ts:678-683`, `src/_astro/src/components/game/people-desk.tsx:407-414`). |
| Train + certify with exam result/retry | partial | yes | no | `train_worker` action; cert attempts and retry day on card, no fee/odds result card (`src/_astro/src/game/action-catalog.ts:685-690`, `src/_astro/src/components/game/people-desk.tsx:375-388`). |
| Spend authority in dollars + worked example | partial | partial | no | Delegation policy shows spend limit; worker card shows spend limit; no dollar slider/example (`src/_astro/src/components/game/people-desk.tsx:606-611`, `:384-387`). |
| Standing duties / rounds / gaps | yes | yes | no | Duty rows, delegation lanes, coverage gaps with next action (`src/_astro/src/components/game/people-desk.tsx:1208-1262`, `:486-705`). |
| Three scores (quality/reliability/review) + sample size | no | no | no | No score projection exists; fatigue/morale/no-show are different fields. |
| Failed review with withheld pay | partial | partial | no | Payroll board shows withheld pay; delegation board Approve/Reject opens verify action (`src/_astro/src/components/game/people-desk.tsx:994-1165`, `:1264-1421`). |
| "Not published" honesty | yes | yes | no | Payroll caption and delegation lane "progress not published" (`src/_astro/src/components/game/people-desk.tsx:1066-1071`, `:1345-1348`). |
| Season reconciliation to NAV | no | no | no | No season crew page; employer obligations show penalties only. |
| Receipt in the dialog | yes | yes | no | Shared step/preview/receipt stages (`src/_astro/src/components/game/action-dialog.tsx:115`, `:492-506`). |
| AI cockpit crew view | no | no | partial | Decision trace lists calls/score deltas/rejections (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`). |

## Gaps

- **No tabbed Worker record.** Specialty, Authority, Duties, Performance are not separate tabs; all readiness is a flat list on one card (`src/_astro/src/components/game/people-desk.tsx:291-483`).
- **No three rolling scores.** Quality, reliability and review discipline with sample sizes and "provisional" do not exist; fatigue/morale/no-show are the closest fields (`src/_astro/src/game/crew-plan.ts:954-1061`).
- **No spend-authority dollar slider or worked example.** Delegation policy shows the amount but no bounded control with "authorizes work up to $X" and the approval path above it (`src/_astro/src/components/game/people-desk.tsx:606-611`).
- **No failed-exam result card with fee/retry.** Cert attempts/retry day are shown as flat text, not a result card (`src/_astro/src/components/game/people-desk.tsx:375-388`).
- **No specialty floor/gap on assignment.** Below-floor options are not listed disabled with "needs 3, has 2" and a training link.
- **Raw ids on a player surface.** Worker cards, certification ledger and delegation board print `font-mono` ids (`src/_astro/src/components/game/people-desk.tsx:324`, `:1191-1192`, `:1331`).
- **No season crew reconciliation page.**

## Proposed UX

Reuse the People desk, shared `ActionDialog`, `Receipt`, `DayRingGauge`, `WorkspaceTabs`, plan queue and inbox — no new desk.

- **Worker record** as a tabbed card (Header, Specialty, Certifications, Authority, Duties, Performance), using the shared tabs component with arrow-key/Home/End navigation; the header reuses the existing worker card fields (`src/_astro/src/components/game/people-desk.tsx:291-483`).
- **Specialty tab**: a closed picker grouped by skill floor; below-floor options stay listed, disabled with "needs 3, has 2" written out and a link to the cheapest course that closes the gap.
- **Training/Certifications tab**: course/certificate pickers with fee, skill gain, published-or-unknown exam odds and the work unlocked; a result card keeps pass/fail, fee spent and the retry date (`src/_astro/src/game/crew-plan.ts:849-899`).
- **Authority tab**: a bounded dollar slider (0 to owner's approval cap) defaulting to the current limit, with a worked sentence ("This authorizes work up to $1,200; above that, you approve") and a delegation preview that names task cost and limit side by side.
- **Roster/Duties tab**: reuses the duty rows, delegation lanes and coverage gaps with suggested responses (`src/_astro/src/components/game/people-desk.tsx:486-705`, `:1208-1421`).
- **Performance tab**: three separate scores — quality, reliability, review discipline — each with a value, sample size, trend word and "provisional" when thin; a failed review's withheld pay appears on the payroll line (`src/_astro/src/components/game/people-desk.tsx:994-1165`).
- **Receipt** stays in dialog with skill/score delta, fee/withheld pay, work unlocked and next exam date, "Do another" (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **AI cockpit strip**: `worker call · skill/score Δ · worker · rejected code` (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`).

**Mode standard.** Guided Farm is mentorship with a readable scoreboard: level 2 for a specialty chip landing, level 3 for a certification sealing onto the record — earned, skippable and warm — while the training card and spend-authority slider stay at level 1 so fee, odds and limits are read without celebration. Manual is level 1: a manager hires, trains, certifies and reviews with focus, bounded dollar controls and no score count-up behind a decision. The AI cockpit is level 0–1: each worker call shows the skill or score delta and a rejected code as facts, with no "star employee" anthropomorphizing. In all three modes a score carries its sample size and "provisional" when thin, a failed exam keeps its fee and retry date, and a duty shows both last-completed and next-due so a roster entry never silently reads as done.

## Data and server needs

- Project a worker-development view with role, skill, certifications, specialty, spend limit, standing duties and the three rolling scores with sample sizes.
- Publish specialty floors and the gap (needs/has) per worker, plus the cheapest closing course.
- Publish training courses (fee, skill gain, certificates granted) and exam outcomes with fee and retry date; label published vs unknown odds honestly.
- Publish the spend limit in dollars and the approval path above it; publish delegation checks (limit and qualification) before queueing.
- Publish quality/reliability/review scores separately with sample size and a "provisional" flag; keep withheld pay tied to the failed review in the ledger.
- Keep skill factors, specialty floors, exam seeding, spend-authority limits, duty materialization, reliability rolls, grading and wage/withholding settlement in the engine; the UI reads and labels them.
- Redaction/privacy: worker ids are farm-internal; lead with names, ids only in disambiguators (`src/_astro/src/components/game/people-desk.tsx:324`).

## Accessibility

- Keyboard path: People desk → worker tab → training card → dialog → confirm; focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264-271`); worker tabs support arrow keys.
- Score cards show value + sample size + trend word, never a sparkline alone; `DayRingGauge` has an `aria-label` with hours and limit (`src/_astro/src/components/game/people-desk.tsx:184-258`).
- Money/hours carry units; spend authority always in dollars with a worked example (`src/_astro/src/components/game/people-desk.tsx:606-611`).
- Tables are keyboard-navigable and sortable; payroll table has a caption and headers (`:1066-1096`).
- Reduced motion removes score count-ups; final values shown.
- 8th-grade copy; specialty, autonomy and withholding explained on first use.
- At 360 px record tabs/training cards/roster board stack with no horizontal overflow; slider/tab rows ≥44 px, accessible names match visible content ("Maria, skill 2, 1 skill point from herd specialty"), axe clean with training dialog open.

## Player mental model and learnability

- **Prerequisites:** skill is learned, people get tired, and authority can be delegated.
- **Likely misconception:** a specialty is just a label, or more workers always means more output. Floors/gates are visible; rest and review matter.
- **First success:** training a hand and watching them qualify for a task they could not take before.
- **Teaching order:** specialty → training → certification → spend limit → roster → review.
- **Safe practice:** practice mode; reassignment reversible; every paid action previewed.

## Usability risks

- **Worker assigned beyond skill** — prevention: floor and gap shown on assignment; recovery: train or pick another hand.
- **Spend authority in wrong unit** — prevention: dollars plus what it buys and worked example; recovery: delegation preview names both.
- **Low score read as final** — prevention: sample size and "provisional" beside value; recovery: more reviews and trend.
- **Failed exam hidden** — prevention: result card with retry date; recovery: training tab.
- **Trust risk — duty looks done because roster says so** — prevention: last-completed and next-due both shown; recovery: run the round.
- **Disabled-option risk** — below-floor specialty stays listed with the gap and training link; recovery: cheapest closing course.

## Emotional experience and pacing

- **Before:** curiosity about the people you hire.
- **During:** the investment feeling — paying for training and waiting for it to pay off.
- **After:** pride when a hand you trained clears a task alone.
- **Peak and ending:** first fully certified crew is the peak; season crew page is the ending. Remove disposable-labour feel — every worker has a record you can read.

## Juice and feedback moments

- **Specialty assigned** (level 2): chip lands and eligible tasks light; reduced motion: static chip; sound: warm tone, opt-in.
- **Certification passed** (level 3): exam card flips to pass and certificate seals onto record; reduced motion: static seal; sound: short celebratory chime, opt-in.
- **Duty round completes** (level 2): round row checks off and next due advances; reduced motion: static row; sound: none.

## Open questions

- How much worker personality is useful before it distracts from the management read?
- Should scores be visible before the first review, or only after a sample?
- How do we teach spend authority without turning it into an accounting lesson?
- Should a failed exam show the seeded odds after the fact, to teach calibration?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Expensive/irreversible actions have preview and confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] Result is visible in journal/inbox and inspectable.
- [ ] Specialty refused below floor with gap and training link; failed exam shows fee/retry.
- [ ] Spend authority in dollars checked at delegation with approval path.
- [ ] Standing duty shows round, last completion, next due.
- [ ] Quality/reliability/review separate with sample sizes; withheld pay on payroll line.
- [ ] Workers/courses/specialties/duties are pickers; no raw id or tool name on People desk.
- [ ] Spend authority bounded with worked example and delegation check.
- [ ] A test names the spend-limit approval path.
- [ ] At 360 px no overflow, axe clean, focus trap/restore on training dialog.

## Core dependencies (out of scope)

- Skill factors, specialty floors, exam seeding and spend-authority limits are engine rules.
- Standing-duty materialization, reliability rolls and task grading are engine/Night models.
- Wage, withholding, payroll and morale/resignation settlement are engine truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
