# Verification-ready farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/86-verification-ready-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current dashboard has genuine audit primitives: a Chain map panel that draws hops only from persisted carriers and marks "Not published" instead of reconstructing values, a verification panel that reads pass/fail/pending outcomes from persisted records with a source label, a `record_chain_audit` Guided Farm action, and a Records dialog. It lacks the inspection-ready workflow the prompt asks for: no duty calendar, no eight-kind check launcher with prerequisites, no findings/priced-vs-posted state, no evidence provenance chip on player surfaces, no conduct card and no audit-packet preview. The Records dialog is explicitly an id browser ("Every id the farm knows about, for forms that ask for one"), the opposite of an inspector's story.

## What the prompt asks for

- An Audit desk with duty calendar, chain-audit report, check launcher, findings list and audit-packet preview.
- Duties done through the tool they name, consuming operator minutes.
- Chain-audit rows bound to a valid chain/duty pair with complete/missing/waived status and counts.
- All eight checks: dig, stand count, coverage, spray card, loss, bin probe, feed audit, calibration, with prerequisites explained before launch.
- An evidence viewer where each row shows whether it was filed by the player, the machine or a work order.
- A finding priced before its rework order is committed, then posted.
- A conduct card separating task-review discipline from verification outcomes and rankability.
- Check previews with prerequisites, operator minutes, cash cost and finding price; receipts with `Do another`.
- "No records returned" worded differently from "0 findings".
- A season record of rework, fines, credits and NAV.

## Current UX support

Legend: yes = named surface; partial = generic/flat; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Duty calendar with windows and enabling tools | partial | partial | no | duty records filtered in People desk `src/_astro/src/components/game/people-desk.tsx:54-58, 1208-1263` |
| Chain-audit report | partial | partial | no | `record_chain_audit` `src/_astro/src/game/action-catalog.ts:1143-1150`; chain map `src/_astro/src/components/game/chain-view.tsx:23-66` |
| Chain-audit row with valid chain/duty pair | no | no | no | generic schema form; no paired picker |
| Eight check kinds launchable with prerequisites | no | partial | no | `src/_astro/src/game/verification-panel.ts:5-6` only `verify_field` / `get_verification_status`; both uncatalogued |
| Pass/fail/pending label on a check | partial | no | partial | `src/_astro/src/game/verification-panel.ts:98-124` maps persisted findings to words |
| Evidence provenance chip on each row | partial | no | no | source label exists in `verification-panel.ts:119-124` but not shown on a player desk |
| Records drawer | partial | no | no | `src/_astro/src/components/game/records-dialog.tsx:104-170` id/kind browser |
| Finding with price before rework | no | no | no | no finding component in the dashboard |
| Audit-packet preview | no | no | no | no packet component |
| Conduct card / rankability | no | no | no | `src/_astro/src/components/game/season-recap.tsx` has rank/crest but no conduct card |
| Duty calendar badge and daily summary | partial | no | no | deadline pin and day recap `src/_astro/src/islands/GameScreen.tsx:280-281, 1191-1209` |
| In-dialog receipt with `Do another` | partial | partial | partial | `src/_astro/src/components/game/action-dialog.tsx:1043-1133` generic |
| Check preview: prerequisites, minutes, cost, price | no | no | no | generic `PreviewPanel` `action-dialog.tsx:516-554` |
| No raw id on player surface | no | no | no | records dialog shows `record.id` and `record.kind` as primary labels `:33-36` |

## Gaps

- There is no Audit desk: the Office dialog tab list (`src/_astro/src/components/game/office-dialog.tsx:76-242`) has no audit tab, and the "Integrity" and "Programs" tabs route to different desks.
- No duty calendar component exists; duty records are only filtered into the People desk's duty rows (`src/_astro/src/components/game/people-desk.tsx:1208-1263`).
- The chain-audit row is a generic schema form; there is no paired chain/duty picker with invalid pairs listed disabled, and no complete/missing/waived select.
- The eight check kinds are not launchable: `VERIFY_TOOL = 'verify_field'` and `get_verification_status` (`src/_astro/src/game/verification-panel.ts:5-6`) have zero entries in `src/_astro/src/game/action-catalog.ts`. The check launcher and its prerequisite list are absent.
- A check result is inferred from persisted fields (`verification-panel.ts:90-117`), not shown in a launcher where prerequisites are checked before selection.
- The Records dialog prints raw ids and kinds as primary labels (`src/_astro/src/components/game/records-dialog.tsx:33-37, 117-118`), with no provenance chip distinguishing filed-by-you from machine-filed.
- No finding card exists, so no price-before-post state and no rework order link.
- No audit packet preview, missing/waived counts or season audit record.
- The receipt labels all detail lines settled (`src/_astro/src/components/game/action-dialog.tsx:984-1007`), which would mislabel a priced-but-unposted finding.
- No conduct card separates review discipline from verification outcomes or states what affects rank.

## Proposed UX

- **Audit desk** added as a tab in the existing Office dialog (not a new top-level desk): duty calendar, chain-audit report, check launcher, findings list and packet preview in one scrollable column.
- **Duty calendar**: one row per duty with window, status, enabling tool and operator minutes; overdue rows first, each opening the named tool via `onOpenAction`.
- **Chain-audit form** reuses `ActionDialog` with a paired chain/duty picker: choosing a duty narrows chains to valid pairs, invalid pairs stay listed disabled with the reason, and status is a select (complete, missing, waived) with the evidence requirement beside it.
- **Check launcher**: eight rows, each with a one-sentence description and prerequisites shown as met or missing before selection; a missing prerequisite names the duty or order that supplies it and links there.
- **Evidence viewer**: each record shows a provenance chip (filed by you / filed by machine / from a work order) and a copyable id as secondary text; "no records returned" is worded separately from "0 findings".
- **Finding card**: what was found, where, evidence checked, rework price and the rework order that closes it; marked "priced, not posted" until the order commits, with cash unchanged.
- **Conduct card**: review discipline and verification outcomes explained separately with what affects rank.
- **Packet preview**: sections with complete, missing and waived counts, compiled from published records only.
- **Reused building blocks**: Office dialog, Shop, Records, More Tools, plan queue, suggestions, inbox, farm map, holdings, crew panel, weather, action dialog, schema-driven forms, entity pickers, AI cockpit.

## Data and server needs

- Expose `verify_field`, `get_verification_status`, `record_duty`, `file_log_entry` and `compile_audit_packet` in the Guided Farm catalog with field/duty prefill keys.
- Publish a duty view with window, status, enabling tool and operator minutes; publish the eight check kinds with prerequisites and a plain-language description.
- Publish findings with state `priced` vs `posted`, price, source record and rework order id, so the UI never invents a charge.
- Publish provenance on every evidence row (`filedBy: player | machine | work-order`) and keep it through the standard view layer (`src/_elysia/app/src/redact.ts:47-95`).
- Publish conduct inputs and rankability separately from money; an unpublished figure stays "Not published" like the KPI header does (`src/_astro/src/components/game/office-dialog.tsx:322-339`).
- Duty codes and record ids are secondary text only on player surfaces.

## Accessibility

- Pass/fail is a word plus an icon, never colour alone; `src/_astro/src/game/verification-panel.ts:8` already defines three status kinds.
- Dates, minutes and dollars are tabular with units.
- Check launcher is a keyboard list; each check explains itself in one sentence before its form.
- Evidence viewer supports a screen reader and a copyable record id as secondary text.
- Reduced motion removes packet animation (`src/_astro/src/styles/global.css:216`); content stays.
- 360 px: duty calendar, chain-audit report and launcher stack to one column; tables scroll inside themselves; 44 px row actions; names match visible status words; axe clean.

## Player mental model and learnability

- **Prerequisites:** inspections look for evidence, not intentions.
- **Likely misconception:** a notice means compliance, or filing a log clears every check. The provenance chip and finding price correct both.
- **First success:** close a finding before it becomes a fine.
- **Teaching order:** duties → chain audit → a check → a finding → the packet.
- **Safe practice:** practice mode; checks re-runnable; no finding destroys a crop.

## Usability risks

- **A check is assumed passed because no error appeared** - prevention: explicit pass/finding state with evidence link; recovery: re-run from the launcher.
- **Caller-filed text is trusted as evidence** - prevention: a provenance chip on every entry; recovery: file the real record.
- **Trust risk: a finding is read as a fine already paid** - prevention: "priced" vs "posted" labels and unchanged cash; recovery: the rework order.
- **Conduct is confused with rank** - prevention: the conduct card says what affects rank; recovery: rankability explanation.
- **A duty window is missed in another tab** - prevention: calendar badge and daily summary; recovery: the overdue row.
- **A check is disabled with no visible reason** - prevention: name the missing prerequisite on the row; recovery: link to the duty that supplies it.
- **"No records returned" reads as zero findings** - prevention: word them differently; recovery: the evidence viewer shows what was searched.

## Emotional experience and pacing

- **Before:** diligence - the season starts with a calendar, not a crisis.
- **During:** methodical work with small satisfactions as rows close; decision surfaces at level 1.
- **After:** relief when the packet is clean; resolve when a finding must be worked.
- **Peak and ending:** the peak is a zero-finding audit; the ending is the season audit record. Remove arbitrary inspection: every finding cites the record it wanted.

## Juice and feedback moments

- **Check passes** (level 2): the check row settles to "pass" and evidence links in; reduced motion: static row; sound: one clean tick, opt-in.
- **Finding closes** (level 2): the finding card closes and the rework order settles; reduced motion: static close; sound: none.
- **Packet compiles** (level 3): sections count up and the packet stamps; reduced motion: static stamp; sound: quiet seal, opt-in.

## Open questions

- How much audit detail is enough before it becomes a wall of rows?
- Should checks feel scary or routine - and does that change how students learn?
- How do we teach evidence provenance without a lecture on databases?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every duty row names its enabling tool and window.
- [ ] A chain-audit row requires a valid chain/duty pair and is bounded.
- [ ] All eight check kinds are launchable with prerequisites explained.
- [ ] Every evidence row shows whether it was filed by the player or automatically.
- [ ] A finding shows its price before the rework order is committed.
- [ ] The packet preview distinguishes complete, missing and waived evidence.
- [ ] No raw tool id, JSON, duty code or record id is a primary label.
- [ ] Chain, duty, check kind and field are pickers; minutes and prices carry units.
- [ ] The check preview shows prerequisites, minutes, cost and finding price before launch.
- [ ] The desk and check form render at 360 px without horizontal overflow and pass axe clean.
- [ ] A test names the behaviour: an invalid chain/duty pair is refused with the pair named, and a priced finding does not change cash until rework posts.

## Core dependencies (out of scope)

- Lifecycle chain definitions, duty windows and operator minutes are engine/catalog truth.
- Verification check evaluation, finding pricing and clean-audit credit are engine rules.
- Operations-log retention and provenance, task grading and rankability are engine authority.
- Exposing the verification and packet tools in the Guided Farm catalog is a frontend/server action-surface change; the engine tools already exist.
