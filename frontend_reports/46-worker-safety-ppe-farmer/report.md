# The worker-safety and PPE farmer

## Verdict
**Playable with manual fallback.** Worker certification is supported by Guided chores and a crew panel, and bin entry can now target a real lot while PPE and filing ids are typeable instead of hidden. There is still no safety dashboard, PPE shop tab or bin-entry checklist, so the protective half of the persona runs from Manual. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
- Read safety, labour-compliance, wellbeing and bin-safety status: certifications, PPE stock, fatigue, heat, incidents, filing deadlines.
- Certify operators for dangerous tasks and keep credentials current.
- Stock PPE, rotate crews out of heat and repetitive strain, and gate confined-space bin entry on oxygen, crust, harness and observer.
- File employment paperwork and pay payroll on time; keep workers-comp costs down.
- Reconcile certification, PPE and compliance spend against injuries, lost labour, claims and NAV.

## Required actions
- Read: `get_safety_status`, `get_labour_compliance_status`, `get_wellbeing_status`, `get_bin_safety_status`.
- Certification: `hire_worker certifications=...`, `train_worker certification=...`, `manage_workforce action=certify`.
- Protection: `buy_ppe ppeId=... quantity=...`, `set_worker_schedule`.
- Bin entry: `bin_entry`, `manage_storage action=enter_bin`.
- Employment: `file_labour_compliance`, `pay_payroll`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Safety, PPE, heat, filing status | More tools reads | Yes - read tools, output in Inbox | Generic run only | No safety dashboard |
| Certify workers | Partial - hire, train and manage-crew chores plus Crew panel | Yes - worker picker, certification fields | Generic run only | No certification matrix or expiry view |
| Buy PPE | More tools specialist; no fields | Partial - `ppeId` free text (ids named in the description), quantity | Generic run only | No PPE shop tab or stock/effect view |
| Heat and ergonomics | More tools specialist | Yes - worker picker, shift and time-off fields | Generic run only | No heat/fatigue indicator |
| Bin entry | More tools specialist; no fields | Yes - lot picker plus oxygen/crust/harness/observer fields | Generic run only | No safety checklist wizard |
| File labour compliance | More tools specialist; no fields | Partial - `filingId` text; prior filings appear in Records with non-matching ids | Generic run only | No filing checklist; picker can offer rejected ids |
| Pay payroll | More tools specialist | Yes - amount field | Generic run only | No workers-comp premium/claims view |
| Advance the clock | Yes | Yes | Yes - the runner advances automatically | None |

## Critical gaps
- **Guided covers only the crew half.** Hire/train/manage-crew are curated chores (`src/_astro/src/game/action-catalog.ts:289-309`), but PPE, bin entry, compliance filing and payroll are reachable only through the specialist fallback (`action-catalog.ts:624-640`), whose dialogs render no fields when the schema has no required argument group (`action-catalog.ts:544-561`; `src/_astro/src/components/game/action-dialog.tsx:104-117`).
- **PPE has no catalog surface.** `buy_ppe` reads `ppeId` (`src/farmbench/tools/registry/compliance.ts:952-975`); the field renders as free text with the allowed ids only in the tool description (`src/_astro/src/components/forms/schema-form.tsx:732-754`). Once stock exists, PPE lines are walked into Records and become a picker (`src/_elysia/app/src/sessions/records.ts:135-184`; `src/_astro/src/game/entity-options.ts:69-94`), but the first purchase is blind.
- **The filing picker can offer invalid ids.** Prior filings surface as `filing` records whose record id is `LABOURFILING-<year>-<filingId>` (`src/farmbench/engine/labour-compliance.ts:325-327`), while the handler accepts only the three published filing ids. A picker value from that record family is rejected.
- **Bin entry is addressable but unguided.** Inventory lots are `lot` records, so `lotId` is a picker; oxygen, crust, harness and observer are typed blind into the form with no safety checklist or named standby-observer guidance.
- **No safety dashboard.** Certification coverage, PPE stock, heat/strain factors, incidents and filing deadlines are scattered across Inbox prose, the crew panel and the generic deadline list.
- **Shop has no PPE tab.** The Shop is now reachable (`src/_astro/src/islands/GameScreen.tsx:607-613`) but only routes seeds/inputs/animals/equipment/people (`src/_astro/src/components/game/shop-dialog.tsx:114-148`).
- **No ruleset or opening scenario.** New Farm accepts seed, blind seed and horizon (`GameScreen.tsx:542-569`) but no ruleset/scenario (`src/_elysia/app/src/protocol.ts:516-533`).

## Recommended UX
- Add a **Safety** card: crew certification matrix (valid/expiring), PPE stock levels and effects, heat and fatigue flags, open incidents, workers-comp premium and filing calendar.
- Add a PPE shop tab with item, effect and stock, backed by `buy_ppe`, and replace the free-text `ppeId` with that catalog picker.
- Use the published filing ids as the `filingId` enum (or filter the record-derived options to them), and add a compliance filing list with one-click File plus a payroll summary with premium/claims.
- Add a **Bin entry** wizard that enforces and displays oxygen, crust, harness and observer gates before calling `bin_entry`.
- Render `get_safety_status` and `get_labour_compliance_status` as structured tables rather than Inbox text.

## Priority
P1 - the persona's protective levers are only partly usable: certification is guided, but PPE, bin entry and filing are Manual-only and unguided.

## Acceptance script
1. Start a Manual session; call `get_safety_status` and `get_labour_compliance_status`; confirm certs, PPE and deadlines in the Inbox, and the Crew panel lists workers with certifications.
2. Run `buy_ppe`: confirm `ppeId` is free text (no catalog picker), buy one item, then confirm it appears in Records and becomes a picker.
3. Train a worker for a certification through the Guided train chore; confirm the credential appears in the Crew panel.
4. Set a worker schedule with shift hours and time off.
5. Run `bin_entry` with the lot picker and oxygen/crust/harness/observer fields.
6. Run `file_labour_compliance` with a published filing id; confirm the prior-filing picker values are rejected by the handler.
7. Advance a night and confirm the incident/premium effects are visible only as Inbox text.

## Core dependencies (out of scope)
- Every required tool exists in the registry (`buy_ppe`, `bin_entry`, `manage_storage`, `file_labour_compliance`, `pay_payroll`, `get_safety_status`, ...); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: WSP-7 (Low) - no safety/PPE entry in the opportunity catalog, so no enabling opportunity points at certification or PPE levers.

## Post-pass update
- **What changed since the first pass:** Entity-key fields now render instead of disappearing (`src/_astro/src/components/forms/schema-form.tsx:676-754`), fed by the Records directory (`src/_elysia/app/src/sessions/records.ts:135-184`) and entity mapping (`src/_astro/src/game/entity-options.ts:69-94`). A Crew panel shows workers, skill, wage, fatigue, morale, certifications and injury/illness with hire/manage/train/fire shortcuts (`src/_astro/src/components/game/workforce-panel.tsx:36-147`). Shop, Records and More Tools are reachable in Guided, and New Farm accepts seed/horizon (`src/_astro/src/islands/GameScreen.tsx:606-629, 542-569`). The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it:**
  - Frontend-fixable: no safety dashboard; no PPE catalog picker or shop tab; filing picker offers invalid record ids; no bin-entry checklist; status reads are Inbox prose; Guided PPE/bin/filing dialogs collect no arguments.
  - Core dependencies: WSP-7 (no safety/PPE opportunity entry). No core tool is missing.
