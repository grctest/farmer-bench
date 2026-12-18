# Breeding and genetics farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/47-breeding-genetics-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Animals desk gives a credible long-game read: a reproduction timeline with dated breeding/calving/lactation stages and days-left badges (`src/_astro/src/components/game/animals-desk.tsx:695-769`, `src/_astro/src/game/herd-plan.ts:367-408`), a herd-work card that books trim/weigh/drench sessions with day, cost and fridge state (`:101-189`), a ration/switch card, treatment clocks and a mineral panel, plus cull/auction actions and a sale gate (`src/_astro/src/game/action-catalog.ts:513-522`, `:1199-1208`, `:1217-1224`). Specialized verbs exist for sync protocols and embryo transfer (`:493-511`). Missing are the dedicated Genetics screen with an EPD/passport/mating-plan matrix, an inbreeding ceiling with a rejected pairing, a capped/paged genetics ledger, and a multi-year gain trend. Selection-index math, inbreeding, conception probability and genetic value are engine truth.

## What the prompt asks for

- See the gene pool: EPDs, pedigree depth, inbreeding, selection goals, replacement pressure and breeding state in one herd view.
- Choose mates wisely: rank by a selection index, see inbreeding against the ceiling, reject a pairing with a reason.
- Time windows: breed naturally or by AI inside the species window, check pregnancy, follow gestation to a scheduled birth.
- Use assisted reproduction: schedule a sync protocol, do timed AI, transfer an embryo with donor/recipient compatibility.
- Cull on value: sell/auction/process with the genetics premium or discount visible.
- Keep records bounded: a paginated genetics ledger that survives a large herd without duplicates.
- Judge the year: whether gain settles inside 365 days; one-year economics vs multi-year potential.
- Deal visible before commitment: index change, inbreeding vs ceiling, semen/embryo cost, conception band.
- In-dialog receipt with "Plan another" and plain-language journal lines.
- Accessibility: keyboard Genetics→animal→dialog, non-color EPD/inbreeding status, units, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd genetics header (inbreeding, top sire, pending AI, calving) | partial | partial | no | Species header + reproduction timeline show stages and days; no inbreeding/index aggregate (`src/_astro/src/components/game/animals-desk.tsx:779-803`, `:695-769`). |
| EPD / pedigree passport | no | no | no | No EPD or pedigree projection exists; `get_genetics` would be a generic form. |
| Mating plan with index + inbreeding ceiling | no | partial | no | No mating matrix; `sync-protocol`/`embryo-transfer` actions exist as generic forms (`src/_astro/src/game/action-catalog.ts:493-511`). |
| Breed / pregnancy check / gestation / calve | partial | partial | no | Reproduction timeline + lifecycle stages with days-left; `breed`/`assist-birth` actions (`src/_astro/src/components/game/animals-desk.tsx:695-769`, `src/_astro/src/game/action-catalog.ts:450-480`). |
| Sync protocol + timed AI | partial | yes | no | `sync-protocol` action with protocol picker; no schedule/AI-date timeline (`src/_astro/src/game/action-catalog.ts:492-501`). |
| Embryo transfer with donor/recipient | partial | yes | no | `embryo-transfer` action with donorHerdId; no compatibility preview (`src/_astro/src/game/action-catalog.ts:502-511`). |
| Cull / auction / process with genetics premium | partial | partial | no | `cull`, `auction-livestock`, `process-livestock` actions; `cullQuote` links sale records (`src/_astro/src/game/herd-plan.ts:695-700`). |
| Paged/capped genetics ledger | no | partial | no | Linked rows virtualize past 50 entries but no cursor/cap indicator (`src/_astro/src/components/game/animals-desk.tsx:428-525`). |
| Sale gate / standstill / withdrawal | yes | yes | no | `saleGate` checks standstill, quarantine, withdrawal and not-published checks (`src/_astro/src/game/herd-plan.ts:855-918`). |
| Receipt in the dialog | yes | yes | no | Shared step/preview/receipt stages (`src/_astro/src/components/game/action-dialog.tsx:115`, `:492-506`). |
| "Not published" honesty | yes | yes | no | `NotPublished` helper used for FAMACHA, four-slot ration, grade forecast (`src/_astro/src/components/game/animals-desk.tsx:771-777`, `:1333-1336`). |
| AI cockpit genetics view | no | no | partial | Decision trace lists calls/rejections only (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`). |

## Gaps

- **No EPD/passport or pedigree projection.** Nothing publishes EPD values, pedigree depth or inbreeding contributors.
- **No mating plan or rejected pairing.** There is no index ranking or ceiling; a high-index over-ceiling pairing cannot be visibly refused.
- **No protocol timeline / timed-AI date.** `sync-protocol` is a generic form; the AI date is not derived and shown read-only (`src/_astro/src/game/action-catalog.ts:492-501`).
- **No paged genetics ledger.** `LinkedRows` virtualizes for size but exposes no "showing 50 of 212" cap or stable cursor (`src/_astro/src/components/game/animals-desk.tsx:428-525`).
- **Raw ids on a player surface.** Reproduction stages, linked rows and the herd-work sessions print `font-mono` ids (`src/_astro/src/components/game/animals-desk.tsx:147-150`, `:437-438`, `:707-712`).
- **No multi-year genetic-gain trend** or one-year-vs-multi-year recap.
- **Cull genetics premium is not shown** as a state-derived quote with a settled ticket.

## Proposed UX

Reuse the Animals desk, shared `ActionDialog`, `Receipt`, `MetricGauge`, `CalendarStrip`, `VirtualLinkedRows`, plan queue and inbox — no new desk.

- **Genetics screen** as tabs (Herd, Mating plan, Breeding, Protocols, Ledger, Cull) inside the Animals desk, using the shared tabs component with arrow-key/Home/End navigation; the herd tab reuses the species header and reproduction timeline (`src/_astro/src/components/game/animals-desk.tsx:695-803`).
- **Animal passport**: EPD bars with units, pedigree tree with a text outline, inbreeding percentage + contributors, offspring count and history; show "not published" for anything the engine withholds.
- **Mating plan**: sire×dam ranked list (or matrix with search at large herd size) with index, inbreeding before/after vs ceiling, expected calf and an over-ceiling reject badge with word + icon + value ("over the 8% ceiling at 9.4%") and alternative sires. Index weights are bounded sliders summing to 100%.
- **Breeding timeline**: heat windows, breedings, pregnancy checks, gestation bar and scheduled births; distinguish bred/checked/calved and label conception as a probability, not a birth.
- **Protocols**: sync cards with days, injections, cost and a read-only AI date derived from the protocol's heat date; transfer records with donor, recipient and success state.
- **Ledger**: reuse `VirtualLinkedRows` but add a "showing X of Y animals" cap indicator, a bounded 25/50/100 picker and a stable cursor (`src/_astro/src/components/game/animals-desk.tsx:428-525`).
- **Cull tab**: ranked list with the state-derived value marked "quote", outlet gate and a settled ticket; every sale passes through `SaleGateBanner` (`src/_astro/src/components/game/sale-gate-banner.tsx:48-140`).
- **Receipt** stays in dialog with record written, index/inbreeding, cost, next date and "Plan another" (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **AI cockpit strip**: `genetics call · animals · index/inbreeding Δ · rejected code`.

**Mode standard.** Guided Farm plays the long game warmly: level 2 for a planned mating or an embryo transfer, level 3 for a pregnancy confirmation and a calf born — earned, skippable, numerically honest — while the mating matrix and index sliders stay at level 1 so comparison is calm. Manual is precise at level 1: a geneticist ranks pairings, books protocols and reads a paged ledger with focus, tabular EPDs and no pedigree animation behind a decision. The AI cockpit is level 0–1: it shows each call, the index/inbreeding delta and rejected codes as facts, with no "best bull" editorializing and no fake conception certainty. In every mode a pairing shows index and inbreeding together, a conception is labelled a probability and never a birth, and the over-ceiling badge is a word + icon + value rather than a color. The same receipt grammar serves all three, differing only in motion, density and opt-in sound.

## Data and server needs

- Project a genetics/herd view with EPDs (units), pedigree depth, inbreeding percentage + contributors, selection goal and breeding state.
- Publish sire/dam candidates from the herd's own ledger-derived list (not caller-supplied ids), with index and inbreeding per pairing and the ceiling value.
- Publish protocol definition (days, cost, injections), derived read-only AI date, and donor/recipient compatibility for transfers.
- Publish conception probability and expected calving date; label them estimates.
- Publish the genetics ledger with a total count, cap indicator and stable cursor; publish cull value with its basis and outlet gate.
- Keep selection-index weights, inbreeding math, conception probability, gestation resolution and genetic value adjustments in the engine; the UI reads outputs.
- Redaction/privacy: animal ids are farm-internal; lead with tag/name + breed + index, ids only in disambiguators (`src/_astro/src/components/game/animals-desk.tsx:147-150`).

## Accessibility

- Keyboard path: map → Animals desk → animal row → dialog → confirm; focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264-271`).
- EPD/inbreeding carry number + icon + word; over-ceiling badge is a word in the accessible name, never color alone.
- Units everywhere: `EPD kg`, `inbreeding %`, `days in gestation`, `$/straw`, `$/embryo`; `fmt` adds units (`src/_astro/src/components/game/animals-desk.tsx:252-261`).
- Pedigree tree has a text outline; ledger has a table view; virtualized rows keep focus visible via `aria-posinset` scroll (`src/_astro/src/components/game/animals-desk.tsx:206-224`).
- Reduced motion removes pedigree/count-up animation; numbers final.
- 8th-grade copy; EPD, index, inbreeding coefficient, sync protocol, timed AI and embryo transfer explained on first use.
- At 360 px matrix/passport/protocol cards stack with no horizontal overflow; animal rows/sliders ≥44 px, axe clean with the mating dialog open.

## Player mental model and learnability

- **Prerequisites:** calves inherit traits; related parents can produce weaker calves; breeding windows are short; AI/transfer are scheduled, not instant.
- **Likely misconception:** the best-looking bull is the best mate for every cow. The plan shows index *and* inbreeding; an over-ceiling high-index pairing is visibly rejected.
- **First success:** planning a mating that improves the index without breaking the ceiling.
- **Teaching order:** read EPDs → plan a mating → breed → pregnancy check → calve → cull → sync/AI → transfer.
- **Safe practice:** practice mode with a small herd; mating plans read-only until confirmed; protocols inspectable before booking.

## Usability risks

- **High index hides inbreeding risk** — prevention: pairing row shows both numbers and a word-badge; recovery: alternative sires listed.
- **Caller-supplied candidate trusted over herd** — prevention: only herd-ledger animals offered, overrides marked; recovery: passport links to real record.
- **Conception read as a birth** — prevention: timeline distinguishes bred/checked/calved; recovery: gestation bar and calving date.
- **Trust risk — cull premium looks guaranteed** — prevention: mark as quote and show inputs; recovery: settled ticket.
- **Disabled-option risk** — out-of-window dams stay listed, disabled with "next heat in 12 days"; recovery: window action opens timeline.

## Emotional experience and pacing

- **Before:** curiosity and ambition — the herd as a long project.
- **During:** careful comparison, then patient gestation with spikes at checks and transfers.
- **After:** quiet pride at a good calf; a lesson when a mating is rejected or pregnancy fails.
- **Peak and ending:** first calf from a planned mating is the peak; multi-year index trend is the ending. Remove spreadsheet dread.

## Juice and feedback moments

- **Mating planned** (level 2): pairing row settles with index/inbreeding and expected-calf card; reduced motion: static; sound: none.
- **Pregnancy confirmed** (level 3): gestation bar starts and calving date stamps; reduced motion: static bar; sound: warm note, opt-in.
- **Calf born** (level 3): card shows parents, index, inbreeding; reduced motion: static; sound: soft low call, opt-in.
- **Embryo transferred** (level 2): donor and recipient connect on timeline; reduced motion: static link; sound: none.

## Open questions

- Does a student feel genetic gain inside 365 days, or should the mode state the payoff is multi-year?
- Should EPDs be numeric, bar-based or both, and which reads best at 8th-grade level?
- Is the mating plan a rank list or matrix, and how many animals before it needs search?
- How should the game handle a herd where the ceiling makes almost no pairing valid?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Expensive/irreversible actions have preview and confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] Result is visible in journal/inbox and inspectable.
- [ ] Pairing shows index and inbreeding; over-ceiling pairing rejected with reason.
- [ ] Breeding window/gestation visible with units; protocol shows schedule, cost, AI date.
- [ ] Ledger is paged, capped and duplicate-free with a stable cursor.
- [ ] Sire/dam/protocol/semen are pickers from herd lists; no raw id or tool name.
- [ ] Conception shown as probability, not birth; cull premium marked quote.
- [ ] Recap separates one-year economics from multi-year potential.
- [ ] A test names the over-ceiling rejection and the probability-not-birth rule.
- [ ] At 360 px no overflow, axe clean, focus trap/restore on the mating dialog.

## Core dependencies (out of scope)

- Selection-index weights, pedigree inbreeding math, conception probability and genetic value adjustments are engine models; the UI displays outputs.
- EPD units, species breeding windows, semen and embryo costs are catalog/engine truth.
- Gestation advancement and protocol resolution are Night rules; the UI shows pending/resolved states.
- If the engine cannot express genetic gain inside 365 days, the recap says so instead of extrapolating.
