# The manure and nutrient-plan farmer

## Verdict
Playable with manual fallback for application, hauling and MMP filing, but not fully playable: storage registration and compost-windrow actions are blocked by hidden id fields, Guided Farm has no manure action beyond a bare soil-amendment form, and there is no storage or MMP workspace.

## Player loop
- Read MMP applicability, fee status, storage fill and field nutrient state; register a pit, lagoon or stockpile before animals produce.
- File the initial/annual manure management plan (and construction review when required), paying capped fees on the anniversary.
- Spread manure only inside setbacks, snow/frozen-ground and winter rules, drawing storage down; compost finished product and apply it through the soil-amendment path; haul or sell surplus at freight-derived prices.
- Watch overflow/runoff alerts and late-filing penalties, recover through the named enabling tool, and reconcile nutrient value, yield and terminal NAV across a year boundary.

## Required actions
Reads: `get_mmp_status`, `get_manure_applications`, `manage_manure action=status`, `get_field_status`, `get_nmp_status`, `get_waste_status`.
Compliance: `file_report` with `report_type=mmp|mmp_initial|mmp_annual_update`, `record_construction_review`.
Storage and handling: `manage_manure action=register|haul|sell|pile|turn|apply`.
Application: `apply_manure` (field, herd, kg, method, incorporation, water class, emergency variance), `apply_soil_amendment`.
Clock: `end_phase`, `advance_one_day` (Night advances storage, compost curing and MMP deadline sweeps).

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Read MMP applicability/fees (`get_mmp_status`) | No | Yes: read-only tool, result in Inbox | Partial: model can call, no strategy brief | No MMP card or deadline countdown in Guided |
| Read manure log (`get_manure_applications`) | No | Yes: Inbox text | Partial | No application history table or filter |
| File MMP (`file_report`) | No | Yes: union form; `report_type` is a field, `action` is free text | Partial | No report-type picker, no fee preview, no filing button |
| Construction review (`record_construction_review`) | No | Yes | Partial | Nothing prompts the player when AU threshold is crossed |
| Register storage (`manage_manure action=register`) | No | Yes: `facilityId` is free text; kind/capacity fields exist | Partial | No facility list; no capacity planning helper |
| Storage status (`manage_manure action=status`) | No | Yes: action is a free-text field unless the schema declares an enum | Partial | Action names must be typed exactly; no action picker |
| Apply manure (`apply_manure`) | No | Yes: field/herd pickers; method enum; huge union schema with field filter | Partial | No Guided spreading action; no setback/winter warning before submit |
| Haul/sell surplus (`manage_manure action=haul|sell`) | No | Yes: kg/distance/id fields | Partial | No freight quote preview or storage gauge |
| Compost (`manage_manure action=pile|turn|apply`) | No | Yes: `windrowId` free text, feedstock kg | Partial | No windrow list or curing status view |
| Apply finished compost (`apply_soil_amendment`) | Button "Apply soil amendment": only required inputs (target field) are rendered | Yes: product/rate fields in the full schema | Partial | Guided hides product, rate and zone; cannot complete a real application |
| Field status (`get_field_status`) | Button "Check a field" | Yes | Partial | Only nutrients; no manure-specific read |

## Critical gaps
- **No manure/storage surface.** `TurnContext` carries no facilities or windrows, so a player cannot see fill level, freeboard, overflow risk or compost cure state without reading raw Inbox payloads.
- **Guided's "Apply soil amendment" is not a usable spreading flow.** `deriveInputs` renders only required arguments, so product, rate and zone are absent; the action will normally be rejected.
- **Multi-action tools have no action picker.** `manage_manure`'s description does not start with "Actions:", so the form adapter cannot derive an enum; the player must know the exact strings `register`, `status`, `haul`, `sell`, `pile`, `turn`, `apply`.
- **No MMP deadline flow.** Deadlines appear in the journal without an enabling tool, and there is no fee preview, anniversary warning or one-click `file_report` prefill.
- **No setback/winter feedback before applying.** The engine may record violations, but the form gives no field-level warning of winter ban, snow cover, water class or AU capacity.
- **No storage or application alerts wired to action.** Overflow and runoff alerts are text only; no button opens the recovery tool.
- **AI cockpit cannot be briefed.** It can launch a model job but has no strategy prompt or stance field.

## Recommended UX
- Add a **Manure** card to Guided: storage gauges (facility, capacity, fill, freeboard), MMP status/anniversary, animal units, last application, and buttons for `manage_manure status`, `file_report`, `apply_manure`, `apply_soil_amendment`.
- Give multi-action tools an explicit action list (`x-actions` or a per-tool adapter) so `manage_manure`, `manage_workforce`, `manage_herd_work` and `manage_water_ops` render an action dropdown and switch to action-specific fields.
- Extend `TurnContext` with manure facilities and windrows and add entity pickers for `facilityId` and `windrowId`; never hide an optional id field silently (`schema-form.tsx:378`).
- Pre-fill `file_report` from a deadline row (`report_type`, due year) and show the modeled fee before submit.
- In the `apply_manure` form, show field readouts (winter ban, setback, AU capacity) beside the inputs and surface the engine's violation code in plain language.
- Add a compost sub-flow (build → turn → cured → apply) with cure-day progress.
- Add a strategy-brief field to AI cockpit jobs.

## Priority
P0: manure storage card plus working `apply_manure`/`apply_soil_amendment` forms. P1: MMP filing from a deadline row and action pickers. P2: compost/haul economics and AI brief.

## Acceptance script
1. Start a Guided farm with livestock and a 365-day horizon. Confirm there is no manure action and no storage facility anywhere in Guided.
2. Switch to Manual. Search `manage_manure`, type action `register`, enter a facility id, kind `pit` and capacity, then submit; confirm the facility exists via `manage_manure action=status`.
3. Search `apply_manure`, pick a field and herd, enter kg and method, preview, then submit; confirm the field nutrient read changes and the storage fill drops.
4. Search `file_report`, choose `report_type=mmp_initial`, submit, and confirm the fee posts and `get_mmp_status` reflects the filing.
5. Confirm a deadline for the annual update appears in the Guided journal without an action button.
6. Confirm the AI cockpit offers no place to enter the manure-compliance strategy brief.

## Core dependencies (out of scope)
- The prompt states that spreading labor, machinery and cost are not modeled; economics therefore cannot be fully reconciled in the UI.
- MF-01: `get_mmp_status` may advertise cadence that Night enforces; fixing the readout is core-side.
- `apply_manure` is a `*`-phase tool whose mutation is blocked during non-interactive Night; the UI can only respect that.
- Opening-scenario/ruleset selection is not exposed by `CreateSessionRequest`.
