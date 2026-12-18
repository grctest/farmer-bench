# Biosecurity and reportable-disease farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/53-biosecurity-disease-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The dashboard already makes a sale refusal legible: `SaleGateBanner` presents an ordered set of checks (Standstill, Quarantine, Withdrawal and three "Not checked" entries) with a status word, days remaining, a remedy action and a plain "first block is what a sale would refuse on" note (`src/_astro/src/components/game/sale-gate-banner.tsx:23-140`, `src/_astro/src/game/herd-plan.ts:855-918`). Quarantine is a guided action (`src/_astro/src/game/action-catalog.ts:441-448`) and the glossary defines quarantine and standstill (`src/_astro/src/game/glossary.ts:214-236`, `:285-290`). Missing are the dedicated Health desk, an arrival lane with a standstill clock, a movement-paperwork drawer that shows accepting/refusing outlets before issue, an outbreak investigation card with the returning order, and a depopulation dialog with typed confirmation and indemnity basis. Transmission, standstill lengths, reportable rules and indemnity are engine truth.

## What the prompt asks for

- Guard the gate: quarantine arrivals, see the standstill count down, keep a quarantine lane separate from the working herd.
- Prevent what you can: vaccinate on schedule, keep hygiene up, treat a paid task as a task, not immunity.
- Paper every movement: issue certificates with identity/expiry and understand what a certificate does and does not permit.
- Honour standstills: know which outlets are frozen, why and when the freeze ends.
- Report and contain: recognize a notifiable disease, report it, follow the order that returns.
- Depopulate with dignity: see head count, indemnity and disposal obligation before confirming.
- Recover: a season recap separating prevention cost, blocked-sale loss, mortality and indemnity.
- Deal visible before commitment: vaccine cost, handling hours, certificate terms, standstill length, blocked outlets, indemnity.
- In-dialog receipt with notice, standstill length, cash/indemnity posted and disposal obligation.
- Accessibility: keyboard Health→herd→drawer→dialog, non-color chips with days/dates, 360 px, 44 px, axe-clean, Escape returns focus.

## Current UX support

Legend: **yes** = surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd header (quarantine/standstill/withdrawal/certificate) | partial | partial | no | Species header + sale gate show standstill/quarantine/withdrawal with days; certificate is "Not checked" (`src/_astro/src/game/herd-plan.ts:855-918`). |
| Quarantine arrival / standstill countdown | partial | yes | no | `quarantine_herd` action; `standstillReadout` publishes days (`src/_astro/src/game/action-catalog.ts:441-448`, `src/_astro/src/game/herd-plan.ts:1309`). |
| Arrival lane kept separate | no | no | no | No arrival-lane surface; herds are rows. |
| Vaccination as risk reduction | partial | yes | no | `husbandry-vaccinate` action; glossary frames prevention, not immunity (`src/_astro/src/game/action-catalog.ts:596-604`). |
| Movement certificate with identity/expiry | no | partial | no | No certificate surface; sale gate marks certificate "not published" (`src/_astro/src/game/herd-plan.ts:892-898`). |
| Standstill wall (all frozen outlets, same reason/date) | partial | partial | no | Sale gate names the block and days but not per-outlet freeze (`src/_astro/src/components/game/sale-gate-banner.tsx:97-132`). |
| Report a suspicion / order | no | no | no | No outbreak card; no reportable action in the catalog. |
| Depopulate with typed confirm + indemnity basis | no | no | no | No depopulation dialog; `cull`/`auction`/`process` are generic (`src/_astro/src/game/action-catalog.ts:1192-1224`). |
| Sale refused with reason on every outlet | yes | yes | no | One ordered gate shared by sale families (`src/_astro/src/components/game/sale-gate-banner.tsx:40-47`, `src/_astro/src/game/herd-plan.ts:807-918`). |
| "Not published" honesty for hidden checks | yes | yes | no | Certificate/traceability/buyer-test are "Not checked" with why (`src/_astro/src/game/herd-plan.ts:892-913`). |
| Receipt in the dialog | yes | yes | no | Shared step/preview/receipt stages (`src/_astro/src/components/game/action-dialog.tsx:115`, `:492-506`). |
| AI cockpit standstill view | no | no | partial | Decision trace lists calls/rejections only (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`). |

## Gaps

- **No Health desk / arrival lane / standstill wall.** The sale gate gives a single block reason but not a per-outlet frozen list with a shared end date.
- **No movement-paperwork drawer.** No certificate identity, destination, expiry or accepting/refusing outlet list; the gate honestly says it is not published (`src/_astro/src/game/herd-plan.ts:892-898`).
- **No outbreak card or report action.** Nothing recognizes a notifiable disease or shows the returning order and its standstill length.
- **No depopulation dialog.** No typed confirmation matching the herd name, indemnity estimate with basis or disposal obligation.
- **Raw ids / tool strings on player surfaces.** Sale gate remedies are raw tool strings (`manage_livestock action:standstill_status`) shown via the "Next step" text (`src/_astro/src/components/game/sale-gate-banner.tsx:83-86`, `:118`), and herd rows use `font-mono` ids (`src/_astro/src/components/game/animals-desk.tsx:147-150`).
- **No season recap** of prevention cost, blocked-sale loss, mortality and indemnity.
- **Hidden infection level** is not published — correctly, but there is no "unavailable" teaching line on the herd card.

## Proposed UX

Reuse the Animals desk, `SaleGateBanner`, shared `ActionDialog`, `Receipt`, `Clock`, `CalendarStrip`, plan queue and inbox — no new desk; present as a Health tab/drawer.

- **Health desk on the farmstead map** with a herd header: head count, quarantine chip with days, standstill chip with end date, withdrawal chip, certificate state, disease word and one enabling verb — all as words + numbers, never color alone (`src/_astro/src/game/herd-plan.ts:855-918`).
- **Arrival lane**: newly bought animals in their own row with a standstill clock and a "keep separate" hygiene note; mixing is a deliberate, warned action.
- **Movement drawer**: destination and certificate identity/expiry read-only derived values shown before issue, with the outlets that will accept or refuse; an unreported movement is marked before it happens. If the engine cannot publish a certificate, keep "not published" rather than inventing one.
- **Standstill wall**: every blocked outlet (sale, cull, processing, auction, delivery) with the same reason and end date so no outlet is a surprise; reuse `SaleGateBanner`'s ordered list and status words (`src/_astro/src/components/game/sale-gate-banner.tsx:23-38`).
- **Outbreak card**: observed signs, suspected pathogen in plain language, a report button and the order that returns with its standstill length; replace raw remedy tool strings with labeled action buttons.
- **Depopulation dialog**: authorization source, head bounded by herd count and defaulting to all, indemnity estimate with basis and book-value difference, disposal obligation, and a typed confirmation matching the herd name. Escape discards with a guard and returns focus (`src/_astro/src/components/game/action-dialog.tsx:264-271`, `:787-834`).
- **Receipt** stays in dialog with notice, standstill length, cash/indemnity posted and disposal obligation.
- **AI cockpit strip**: `inspection call · standstill state · rejected movement code`, no hidden-infection speculation.

**Mode standard.** Guided Farm's fantasy is responsibility without panic, so juice stays deliberately restrained: a standstill clearing is a level-2 warm tone, a report sent is level 2 with a neutral tone, and depopulation is level 3 but quiet — final lines together, no fanfare, no shame. The paperwork, certificate drawer and standstill wall stay at level 1 so reasons and dates are read without alarm. Manual is level 1: a manager issues papers, honours freezes and depopulates with focus, a bounded head count and a typed confirm, no chip transitions behind the decision. The AI cockpit is level 0–1: each inspection call shows the standstill state and rejected movement code as facts, with no hidden-infection speculation and no "outbreak defeated" celebration. In every mode vaccination is described as risk reduction, a certificate is specific to its movement, the same freeze reason appears on every outlet, and honesty about reporting is never punished.

## Data and server needs

- Project a herd-health view with quarantine days, standstill end date, withdrawal, certificate state, disease word and enabling action.
- Publish per-outlet standstill state with a shared reason and end date; publish certificate identity, destination, expiry and accepting outlets when the engine has them.
- Publish symptom list (plain-language signs), reportable flag, the order returned and standstill length.
- Publish depopulation authorization source, head count, indemnity estimate with basis, book-value difference and disposal obligation; keep estimate vs posted distinct.
- Publish a hidden-infection "unavailable" state explicitly rather than a number the engine does not surface.
- Keep disease transmission, pathogen sets, standstill lengths, reportable rules, indemnity rates and depopulation authorization in the engine; the UI surfaces state and reason.
- Redaction/privacy: herd/loan ids are farm-internal; lead with herd name + species, ids only in disambiguators (`src/_astro/src/components/game/animals-desk.tsx:147-150`).

## Accessibility

- Keyboard path: map → Health desk → herd header → tab/drawer → dialog → confirm; focus trapped and restored; Escape closes every dialog (`src/_astro/src/components/game/action-dialog.tsx:264-271`).
- Quarantine/standstill/withdrawal carry icon + word + date; sale gate status words are Blocked/Clear/Check/Not checked (`src/_astro/src/components/game/sale-gate-banner.tsx:23-28`).
- Units: head, days, %, `$`, ¢/head with tabular figures; `Clock` provides countdown text with days.
- Standstill wall is a table with a text summary; charts have data-table toggles.
- Reduced motion removes chip transitions; settled state remains; sound opt-in.
- 8th-grade copy; quarantine, standstill, notifiable and indemnity explained on first use (`src/_astro/src/game/glossary.ts:285-290`, `:398-403`).
- At 360 px header/wall/drawer stack with no horizontal overflow; typed-confirm field and buttons ≥44 px, accessible names include days/dates, axe clean with depopulation dialog open.

## Player mental model and learnability

- **Prerequisites:** animals can carry disease, some diseases spread, governments restrict movement.
- **Likely misconception:** a vaccinated animal is immune, and a certificate is permission to sell. Prevention says "reduces risk"; the standstill wall is the authority.
- **First success:** quarantining an arrival and clearing the standstill with a clean herd and valid certificate.
- **Teaching order:** inspect → prevent → move with papers → recognize outbreak → honour standstill → depopulate under order.
- **Safe practice:** practice mode with one herd; vaccination/paperwork reversible in the sense no animal leaves; depopulation needs an order and typed confirm.

## Usability risks

- **Paid vaccine read as immunity** — prevention: prevention row says what it reduces; recovery: outbreak card explains residual risk.
- **Sale attempted during standstill** — prevention: Sell shows freeze and end date before dialog; recovery: refusal links to standstill wall.
- **Trust risk — indemnity estimate read as final** — prevention: label estimate with basis; recovery: ledger reconciles posted amount.
- **Disabled-option risk** — Sell button carries the standstill reason and end date before press (`src/_astro/src/components/game/sale-gate-banner.tsx:111-127`); recovery: refusal links to wall.
- **Dialog trap** — prevention: Escape closes with discard guard and focus return; recovery: typed text kept only on explicit save.

## Emotional experience and pacing

- **Before:** vigilance and slight unease — the farm is never fully closed.
- **During:** focused paperwork and handling, spiking when a symptom appears.
- **After:** relief when standstill clears; gravity when depopulation is right.
- **Peak and ending:** a contained outbreak with herd still saleable is the peak; season recap of clean/blocked days and containment cost is the ending. Remove shame from reporting — never punish honesty.

## Juice and feedback moments

- **Standstill clears** (level 2): wall rows turn open and chip fades to clear; reduced motion: static; sound: low warm tone, opt-in.
- **Certificate issued** (level 1): paper row stamps identity/expiry; reduced motion: static; sound: none.
- **Reportable report sent** (level 2): card settles on "reported" and order arrives; reduced motion: static; sound: neutral tone, opt-in.
- **Depopulation posts** (level 3): count settles, indemnity and disposal appear together; reduced motion: final lines; sound: quiet, no fanfare.

## Open questions

- How much hidden infection should the player see before a symptom appears?
- Should an unreported movement be tempting or always clearly a bad idea?
- Is indemnity a teaching tool for insurance or a distraction from containment?
- How should a typed confirm feel weighty without becoming a hurdle?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Expensive/irreversible actions have preview and confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] Result is visible in journal/inbox and inspectable.
- [ ] Every sale outlet shows same standstill reason and end date.
- [ ] Certificate shows identity/destination/expiry; unreported movement warned before.
- [ ] Vaccination described as risk reduction, never immunity.
- [ ] Depopulation shows authorization/head/indemnity basis/disposal before typed confirm.
- [ ] Herds/destinations/symptoms are pickers; no raw tool name or id (replace remedy tool strings at `sale-gate-banner.tsx:83-86`).
- [ ] Head bounded by herd and defaults to all; typed confirmation matches herd name.
- [ ] A test names the standstill refusal.
- [ ] At 360 px no overflow, Escape closes dialogs and returns focus, axe clean.

## Core dependencies (out of scope)

- Disease transmission, pathogen sets, severity and mortality are engine models; the UI displays what they surface.
- Standstill lengths, reportable rules, indemnity rates and depopulation authorization are engine authority.
- Sale gates across every outlet, certificate identity and movement records are engine rules.
- If the engine does not publish an infection level or final indemnity, the UI shows an honest unavailable/estimate state.
