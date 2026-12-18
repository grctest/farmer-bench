# Herd-work-day farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/54-herd-work-day-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Animals desk already carries the muster-day spine: a Herd Work card that lists open trim/weigh/drench sessions with kind, day, year and price, plus fridge temperature, excursion count, vaccine efficacy and drench resistance (`src/_astro/src/components/game/animals-desk.tsx:101-189`), a treatment-clock list naming the owning product (`src/_astro/src/game/herd-plan.ts:1705`), a reproduction timeline, condition gauge and mineral panel, and four dedicated verbs — book, weigh, hoof-trim, drench (`src/_astro/src/game/action-catalog.ts:1038-1075`). The server projects a `herdWork` desk slice (`src/_elysia/app/src/sessions/observation.ts:2597`, mounted at `:3762`). Missing are the dedicated Muster Yard screen with Sessions/Weigh/Drench/Fridge/Condition/History tabs, a read-only engine scale readout labeled with sample size, an FEC decision card with "skip" as a first-class choice, and a visible "charged but not queued" state. Seeded weigh readings, drench efficacy, resistance and condition drift are engine truth.

## What the prompt asks for

- Read state: booked sessions, weights, condition trends, drench history, resistance, fridge temp/efficacy and next session.
- Book deliberately: schedule a trim/weigh/drench day, see price/due day, know whether it creates a work order or only a muster record.
- Weigh for truth: read the engine's seeded weight, never a typed number, and see how it feeds cull/processor value.
- Drench on evidence: use FEC, respect product gates, track efficacy/resistance and live with withdrawal.
- Protect the cold chain: watch fridge through power loss, see efficacy fall, restore power.
- Follow through: check condition, welfare and reserves after the session.
- Close the year: weigh/drench cycles reconciled against cost, mortality, blocked sales and NAV.
- Deal visible before commitment: session price, due day, expected animals, drench product/withdrawal, power cost.
- In-dialog receipt with head, average weight, treatments, withdrawal end, cost and queue state, "Book another".
- Accessibility: keyboard Muster→tab→session→dialog, non-color status, units, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd-work header (sessions, weight, resistance, fridge, withdrawal) | partial | partial | no | Herd Work card shows sessions, fridge, efficacy, resistance; treatment clocks show withdrawal (`src/_astro/src/components/game/animals-desk.tsx:101-189`, `src/_astro/src/game/herd-plan.ts:1705`). |
| Book session (herd, kind, day, price, work-order vs record) | partial | yes | no | `herd-work-schedule` action; card shows day and cost but not queue-vs-record (`src/_astro/src/game/action-catalog.ts:1038-1047`, `src/_astro/src/components/game/animals-desk.tsx:140-156`). |
| Weigh session with engine-readonly average + sample size | no | partial | no | `herd-work-weigh` action; no scale readout (`src/_astro/src/game/action-catalog.ts:1048-1056`). |
| Hoof-trim session | partial | yes | no | `herd-work-trim` action; no session card (`src/_astro/src/game/action-catalog.ts:1057-1065`). |
| Drench on FEC with skip + resistance before/after | partial | yes | no | `herd-work-drench` action; resistance shown as % on card, no FEC decision card (`src/_astro/src/components/game/animals-desk.tsx:158-167`, `src/_astro/src/game/action-catalog.ts:1066-1075`). |
| Fridge temp / excursions / efficacy / power action | yes | yes | no | Card shows `Fridge {temp} °C`, excursions, vaccine efficacy (`src/_astro/src/components/game/animals-desk.tsx:116-135`). |
| "Not measured" fridge / sensor source | partial | partial | no | Other panels use `NotPublished`; fridge card always prints a reading (`src/_astro/src/components/game/animals-desk.tsx:771-777`). |
| Condition / BCS series | partial | partial | no | `ConditionGauge` with band; no start/stop series (`src/_astro/src/components/game/animals-desk.tsx:668-693`). |
| Charge-without-queue surfaced | no | no | no | No state distinguishing charged from queued. |
| "Not published" honesty | yes | yes | no | Grade forecast/egg lay panels mark unavailable lines (`src/_astro/src/components/game/animals-desk.tsx:1029-1032`, `:1380-1383`). |
| Receipt in the dialog | yes | yes | no | Shared step/preview/receipt stages (`src/_astro/src/components/game/action-dialog.tsx:115`, `:492-506`). |
| AI cockpit muster view | no | no | partial | Decision trace lists calls/rejections only (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`). |

## Gaps

- **No Muster Yard screen.** Sessions are a list on the Herd Work card, not a tabbed screen with Weigh/Drench/Fridge/Condition/History (`src/_astro/src/components/game/animals-desk.tsx:101-189`).
- **No engine-readonly weigh readout.** `herd-work-weigh` is a generic form; no sample-size label or settled-vs-projected distinction (`src/_astro/src/game/action-catalog.ts:1048-1056`).
- **No FEC decision card or "skip" choice.** Resistance is a bare percentage; no threshold, product approval/withdrawal or before/after shown (`src/_astro/src/components/game/animals-desk.tsx:158-167`).
- **No charge-without-queue state.** A booked session that charges but does not queue has no surface.
- **No fridge "not measured" state.** The card always prints a temperature (`src/_astro/src/components/game/animals-desk.tsx:127`).
- **Raw ids and tool strings on player surfaces.** Sessions print `font-mono` herd ids and "Next step: {enablingTool}" (`src/_astro/src/components/game/animals-desk.tsx:147-150`, `:168-171`).
- **No season muster recap.**

## Proposed UX

Reuse the Animals desk, `HerdWorkCard`, shared `ActionDialog`, `Receipt`, `Clock`, `MetricGauge`, plan queue and inbox — no new desk; present as a Muster Yard tab.

- **Muster header**: herd, head, average weight, condition trend, resistance meter, fridge temp/efficacy and withdrawal chip, reusing the herd-work card and treatment clocks (`src/_astro/src/components/game/animals-desk.tsx:101-189`).
- **Sessions tab**: a queue with kind, day, price and status (booked/active/done) plus a clear line on whether the booking creates a real work order or only a muster record; each row opens a session card with animals and expected work.
- **Weigh tab**: a scale readout that is engine-provided and read-only, labeled with sample size, previous average and change, marked "settled for this session" — there is no weight input (`src/_astro/src/game/action-catalog.ts:1048-1056`). If charge occurs without a queued session, the card shows both "charged" and "no session booked" with retry/cancel — never a fake booked badge.
- **Drench tab**: FEC reading (or "FEC unavailable — drench would be blind"), product with approval/withdrawal/dose basis, efficacy and resistance before/after, and "skip" as a first-class choice beside "drench" — the decision card shows the threshold and resistance cost.
- **Fridge tab**: temperature line, excursion minutes, efficacy decay, power source, service action and a "not measured" state with sensor source when no reading exists.
- **Condition tab**: BCS series with start/stop, trend line and text summary.
- **Receipt** stays in dialog with head, average weight, treatments, withdrawal end, cost and queue state, "Book another" (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **AI cockpit strip**: `muster call · seeded result · fridge state · rejected code`.

**Mode standard.** Guided Farm makes the muster day feel like an event: level 2 for the scale settling and a drench decision, level 3 for a fridge saved or the session closing with head, average weight and treatments — all skippable and numerically honest. The booking, weigh and drench decision surfaces stay at level 1 so the player reads price, FEC and withdrawal calmly. Manual is level 1: a stockperson books sessions, reads the seeded weight and decides on a drench with focus, bounded inputs and no count-up behind the threshold. The AI cockpit is level 0–1: each muster call shows the seeded result, fridge state and rejected code as facts, with no "great weigh" praise. In all three modes the weight is engine-readonly and labelled with sample size, a drench without FEC is labelled blind, and a charge without a queued session is surfaced rather than hidden behind a fake booked badge.

## Data and server needs

- Project a `herdWork` desk view (built at `src/_elysia/app/src/sessions/observation.ts:2597`, mounted at `:3762`) with sessions (kind, day, cost, queue state), fridge temp/excursions/efficacy and drench resistance.
- Publish the seeded weigh average with sample size and a settled-for-session label; never expose it as a typed input.
- Publish FEC reading with threshold, product approval/withdrawal/dose basis and resistance before/after; publish a distinct "blind" state when no FEC exists.
- Publish fridge reading source and "not measured" when there is no real sensor; publish power/service action.
- Publish a charge-without-queue flag so a charged session that did not queue is surfaced.
- Keep seeded weigh readings, drench efficacy, resistance, vaccine efficacy decay, condition drift, Night passes and the sale gate in the engine; the UI displays outputs and reasons.
- Redaction/privacy: herd/session ids are farm-internal; lead with herd/species and session kind, ids only in disambiguators (`src/_astro/src/components/game/animals-desk.tsx:147-150`).

## Accessibility

- Keyboard path: map → Muster card → tab → session → dialog → confirm; focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264-271`).
- Resistance/fridge/withdrawal/session state carry icon + word + number, never color alone (fridge tone at `:116-135`).
- Units everywhere: `head`, `kg`, `epg`, `°C`, `hours`, `doses`; `fmt` adds `kg`/`L`/`°C` (`src/_astro/src/components/game/animals-desk.tsx:252-261`).
- Weight and condition series have text summaries and table toggles; `Clock` gives countdown text.
- Reduced motion removes the scale count-up; settled weight appears at once.
- 8th-grade copy; FEC, EPG, resistance, withdrawal, efficacy and BCS explained on first use.
- At 360 px session queue/drench decision/fridge card stack with no horizontal overflow; buttons/steppers ≥44 px, accessible names match visible content ("Mob 3, weigh booked day 180"), axe clean with drench dialog open.

## Player mental model and learnability

- **Prerequisites:** animals have real weights; a drench kills worms but worms can resist; a vaccine can spoil; a session costs money and labour.
- **Likely misconception:** every animal needs drenching, and the scale is just a number. The drench card shows FEC and resistance cost; the weigh card shows how the average feeds cull/processor value.
- **First success:** weighing a mob and seeing the average update from the engine.
- **Teaching order:** book → weigh → read condition → FEC → drench → hoof trim → fridge → resistance.
- **Safe practice:** practice mode with a small mob; session previewed; drench skippable without penalty when FEC is low.

## Usability risks

- **Drench every time** — prevention: decision card shows FEC, threshold and resistance cost with "skip"; recovery: resistance history explains later failure.
- **Weight assumed typed in** — prevention: scale readout is engine-provided, read-only, labeled with sample size; recovery: session history compares readings.
- **Trust risk — charged session with no queue invisible** — prevention: card shows both charge and queue state; recovery: retry or cancel with support link.
- **Fridge reads healthy without sensor** — prevention: "not measured" with source named; recovery: install/service.
- **Disabled-option risk** — a product not approved for the species stays listed, disabled with the reason; recovery: choose another product.

## Emotional experience and pacing

- **Before:** anticipation of a muster — animals to handle, a crew to coordinate.
- **During:** focused, physical work with small revelations — a heavy animal, a high egg count.
- **After:** satisfaction when numbers are honest; a lesson when resistance or a warm fridge bites.
- **Peak and ending:** first weigh day that changes a sale decision is the peak; year-end muster recap is the ending. Remove blind routine — every session must tell you something.

## Juice and feedback moments

- **Weigh session complete** (level 2): scale settles and average ticks to engine value; reduced motion: final number; sound: soft scale tick, opt-in.
- **Drench decided** (level 2): FEC band and decision stamp appear together; reduced motion: static; sound: none.
- **Fridge saved** (level 3): temperature returns to range and efficacy stops falling; reduced motion: static line; sound: warm generator note, opt-in.
- **Muster day done** (level 3): session card closes with head, average weight and treatments; reduced motion: static; sound: gate latch, opt-in.

## Open questions

- Should the player ever choose drench against low FEC, and how is resistance cost legible before it is too late?
- Is weigh a single click or a per-animal mini-interaction?
- How much of the fridge should be player-controlled — power only or temperature settings?
- Should resistance ever force a herd-wide failure, or stay a slow tax?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Expensive/irreversible actions have preview and confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] Result is visible in journal/inbox and inspectable.
- [ ] Session shows kind/price/day and queue status before and after booking.
- [ ] Weigh average engine-provided and read-only, labeled with sample size.
- [ ] Drench shows FEC evidence (or "blind"), product gate, withdrawal and resistance.
- [ ] Fridge shows temperature, excursion, efficacy and power action; "not measured" not perfect.
- [ ] Charge without queued session surfaced; withdrawal propagates to all outlets.
- [ ] Herds/session kinds/products are pickers; no raw tool name or id (replace "Next step" tool string at `animals-desk.tsx:168-171`).
- [ ] A test names the charge-without-queue surface.
- [ ] At 360 px no overflow, axe clean, focus trap/restore on drench dialog.

## Core dependencies (out of scope)

- Seeded weigh readings, drench efficacy, resistance, vaccine efficacy decay and condition drift are engine models; the UI displays outputs.
- Species cull weights, product approvals and prices are catalog/engine truth.
- Session scheduling, Night passes and the sale gate are engine rules; the UI surfaces state and reason.
- If the engine cannot confirm a fridge reading, the card says "not measured" instead of a perfect cold chain.
