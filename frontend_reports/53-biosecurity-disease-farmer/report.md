# The biosecurity and reportable-disease farmer

## Verdict
Playable with manual fallback. The Manual tool browser can drive movements, standstills, reportables and depopulation, but Guided Farm only offers herd status, quarantine, treat, sell and diagnostic buttons; there is no standstill banner, movement-certificate flow or outbreak command surface.

## Player loop
- Inspect herds each day: disease pressure, quarantine, arrival standstill, certificates, treatments, withdrawal and mortality.
- Prevent: vaccinate, run health programmes and diagnostics, keep barn hygiene and predation controls current.
- Control arrivals: buy stock, honour the arrival standstill, issue movement certificates before any sale or transfer.
- On outbreak: report the notifiable pathogen, obey the standstill/quarantine order, freeze every sale outlet, and depopulate with indemnity only when authorized.
- Reconcile prevention, treatment, blocked-sale, mortality, depopulation and indemnity against cash, receivables and NAV.

## Required actions
Reads: `get_herd_status`, `get_livestock_movements`, `manage_livestock action=inspect|standstill_status`.
Prevention: `husbandry_task task=vaccinate`, `schedule_health_programme`, `run_herd_diagnostic`, `manage_predation action=register|install|hygiene|dispose`.
Arrivals and movements: `buy_livestock`, `manage_livestock action=movement|movement_permit|movement_paperwork`.
Outbreak: `manage_livestock action=report_disease|reportable_disease|disease_order`.
Sales and processing: `manage_livestock action=sell`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`.
Depopulation: `manage_livestock action=depopulate|depopulation|depopulation_order`.
Clock: `end_phase`, `advance_one_day` (Night disease passes).

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Herd status (`get_herd_status`) | Button "Check a herd" | Yes | Partial: model only, no brief | Guided has no disease/quarantine/standstill badge summary |
| Inspect (`manage_livestock action=inspect`) | No (only "Treat"/"Check") | Yes: action dropdown derived from the tool description | Partial | No Guided inspection action |
| Standstill status/set (`standstill_status`, `standstill`) | No | Yes | Partial | No standstill banner or countdown anywhere |
| Movement certificate (`movement`, `movement_permit`, `movement_paperwork`) | No | Yes: herd picker; certificate/premises ids are free text | Partial | No premises picker; no certificate workflow or validity check |
| Buy livestock (`buy_livestock`) | Button "Buy animals": declared schema shows fields, but Shop prefill is unreachable | Yes: housing picker and species fields | Partial | Guided purchase is not reachable from a Shop flow |
| Vaccinate (`husbandry_task task=vaccinate`) | No | Yes: action/kind fields in union form | Partial | No Guided prevention action |
| Health programme/diagnostic (`schedule_health_programme`, `run_herd_diagnostic`) | Diagnostic button only | Yes | Partial | Programme scheduling absent from Guided |
| Predation/hygiene (`manage_predation`) | No | Yes: action dropdown; `controlId` conditional | Partial | No barn-hygiene or predation action in Guided |
| Report disease (`report_disease`, `reportable_disease`, `disease_order`) | No | Yes: pathogen/severity/standstill fields | Partial | No outbreak button, no pathogen picker, no order countdown |
| Sale outlets (`sell`, `cull_livestock`, `process_livestock`, `send_to_processing`) | Only "Sell livestock" (target herd; no head/class fields) | Yes: all outlets | Partial | Guided cannot cull/process; sell form lacks quantity/class |
| Depopulate (`depopulate`) | No | Yes: head/reason fields; indemnity is engine-set | Partial | No indemnity preview, no authorization status, no disposal follow-up |
| Quarantine (`quarantine_herd`) | Button "Quarantine a herd" | Yes | Partial | Guided renders only the herd target; reason/days are hidden |

## Critical gaps
- **No containment state surface.** Standstill, quarantine, withdrawal and movement blocks are not shown as a banner or gate on the farm board; the player must read raw herd status output.
- **No movement-certificate flow.** The persona's core gate (certify every movement, no quick resale) has no Guided action and no premises entity picker in Manual; `toPremisesId` and certificate ids are typed blindly.
- **No outbreak command.** Reporting, disease orders and depopulation are absent from Guided, and a reportable event will arrive as an alert without an action button.
- **Guided animal actions are hollow.** "Treat", "Sell livestock" and "Quarantine" render only the herd target because the catalog shows required arguments only; product, dose, head and reason fields never appear.
- **Sale gates are invisible.** There is no UI that shows which outlet is blocked and why before the player stages a sale.
- **AI cockpit cannot be briefed** with the containment strategy.

## Recommended UX
- Add a **Herd health** card per herd: disease status, quarantine/standstill countdown, withdrawal, certificate validity, mortality, and buttons for inspect, vaccinate, report, movement, depopulate.
- Put a global red standstill banner on Guided and Manual with the affected premises/cohort and "No sales" state.
- Build a movement wizard: pick herd → destination premises (picker) → issue/attach certificate → preview gate result.
- Add action-specific subforms so `manage_livestock` actions expose their own fields (pathogen/severity, head/class, reason) instead of the union schema.
- Add premises and certificate entity options to `TurnContext`.
- Show depopulation authorization, head removed, indemnity rate and cash posting in a preview before submit.
- Add a strategy-brief field to AI cockpit jobs.

## Priority
P0: standstill/containment banner and outbreak actions (report, order, depopulate). P1: movement-certificate wizard and premises picker. P2: prevention scheduling and AI brief.

## Acceptance script
1. Start a Guided farm with livestock. Confirm no standstill, movement, report or depopulate action exists and no standstill banner is shown.
2. In Manual, search `manage_livestock`, choose action `inspect`, submit for a herd, and confirm the Inbox shows disease/withdrawal details.
3. Choose action `report_disease`, enter a pathogen and severity, submit, and confirm the standstill appears in `standstill_status`.
4. Try `sell` for that herd and confirm the gate rejects before head/cash change.
5. Issue a movement certificate, then retry the sale and confirm the gate result changes.
6. Choose action `depopulate`, enter head/reason, preview, and confirm indemnity/cash details are shown before submit.
7. Confirm the AI cockpit has no strategy-brief input.

## Core dependencies (out of scope)
- Opening-scenario/ruleset selection and fixed-seed entry are not available in human modes.
- Disease progression, standstill authorization and indemnity rates are engine-owned; the UI can only display and submit.
