---
lat:
  require-code-mention: true
---
# Web dashboard tests

Dashboard test specifications for src/_astro/tests, one section per test file.

## achievements

Verifies achievements: collects tool names from journal calls and skips bad lines; earns milestones from deeds and the calendar; a fresh farm has nothing earned.

Covers [[src/_astro/tests/achievements.test.ts]] with 4 tests.

## action-catalog-emergency-nursery

Verifies emergency and nursery verbs: respond-incident targets the open incident and asks for a playbook action; protect-flood-assets offers real machines, structures and assets; plant-transplants takes the destination field and a batch id.

Covers [[src/_astro/tests/action-catalog-emergency-nursery.test.ts]] with 4 tests.

## action-catalog-matrix

Verifies tool dialog smoke matrix: the reference fixture loads every published tool; every guided action de-aliases its fields; every required schema alternative is represented as a field.

Covers [[src/_astro/tests/action-catalog-matrix.test.ts]] with 7 tests.

## action-dialog-interaction

Verifies action dialog interaction: Review moves to the preview stage and Back returns; an out-of-range quantity blocks Review and explains why; confirming keeps the dialog open on a receipt, and Do another resets it.

Covers [[src/_astro/tests/action-dialog-interaction.test.tsx]] with 4 tests.

## action-dialog

Verifies guided action dialog: order supplies asks for product and quantity with live cost context; one field per alias family and no engine-owned readouts; prefill aliases land on the rendered input keys.

Covers [[src/_astro/tests/action-dialog.test.tsx]] with 17 tests.

## action-dock

Verifies action dock: shows the recommendation with its reason and a single button; renders intent tabs with the available count per intent; puts a blocked reason on the chip face, not only in a tooltip.

Covers [[src/_astro/tests/action-dock.test.tsx]] with 4 tests.

## action-guidance

Verifies guidance text: lessons stay short enough to read in a dialog; arguments group by what the player is choosing; an active supply shock is named on the order summary.

Covers [[src/_astro/tests/action-guidance.test.ts]] with 4 tests.

## action-intents

Verifies intent mapping: maps engine verbs to player intents; unknown verbs fall back to the business intent; regroups verb groups under intents and keeps actions.

Covers [[src/_astro/tests/action-intents.test.ts]] with 11 tests.

## alert-order

Verifies alert order: puts critical work first without losing the engine order inside a band; keeps one row per event identity; falls back to the message when no id is published.

Covers [[src/_astro/tests/alert-order.test.ts]] with 3 tests.

## apiary-desk

Verifies apiary desk: renders an empty state with the placement actions; renders hive cards with engine readings; keeps the desk honest when a hive slice is absent.

Covers [[src/_astro/tests/apiary-desk.test.ts]] with 3 tests.

## apiary-plan

Verifies apiary hives: parses colony rows and drops rows without a colony id; accepts a hives object and tolerates a missing slice; forage percent rounds the engine index.

Covers [[src/_astro/tests/apiary-plan.test.ts]] with 15 tests.

## automation-plan

Verifies automation plan: keeps only automation, controller and transfer records; renders only present fields and formats money and units; warns when no rule is bound or the rule is empty.

Covers [[src/_astro/tests/automation-plan.test.ts]] with 19 tests.

## buyer-card

Verifies buyer card: shows every published standing fact; names unpublished fields instead of guessing; suspension names the authority that reported it.

Covers [[src/_astro/tests/buyer-card.test.ts]] with 4 tests.

## carryover-plan

Verifies carryoverRows: flattens the bounded carryover record into labelled typed rows; classifies money keys separately from counts; returns no rows for empty or undefined records.

Covers [[src/_astro/tests/carryover-plan.test.ts]] with 11 tests.

## chain-plan

Verifies chain plan: draws a hop only from a persisted carrier, never from a shared day; starts at the upstream origin and keeps the carrier field and reader; inspector reads severity and day verbatim and says when absent.

Covers [[src/_astro/tests/chain-plan.test.ts]] with 11 tests.

## chore-wizard

Verifies chore wizard shell: shows the guided-setup chips and the next-step note; every guided wizard uses the shared shell; the seal says whether it settled.

Covers [[src/_astro/tests/chore-wizard.test.tsx]] with 4 tests.

## cold-watch

Verifies cold watch band: maps the published risk to warm, watch and cold at the 25% alert.

Covers [[src/_astro/tests/cold-watch.test.ts]] with 1 tests.

## competitor-plan

Verifies competitor rows: maps neighbour and competitor records only; computes delta and ratio against the farm NAV; always labels the comparison unofficial.

Covers [[src/_astro/tests/competitor-plan.test.ts]] with 13 tests.

## contractor-plan

Verifies contractor plan: keeps future weeks and maps week starts; returns nothing without a quote; estimates crew cost from acres and rate.

Covers [[src/_astro/tests/contractor-plan.test.ts]] with 3 tests.

## cosmetics

Verifies cosmetics: maps known achievements to a reward and ignores unknown ids; lists only earned rewards; shows the highest earned title in ladder order.

Covers [[src/_astro/tests/cosmetics.test.ts]] with 4 tests.

## counterparty-plan

Verifies counterparty directory: keeps counterparty kinds and maps published fields; dedupes by id and fills missing fields; adds community reputation, regulator and coop facts.

Covers [[src/_astro/tests/counterparty-plan.test.ts]] with 18 tests.

## coverage-receipt

Verifies coverage receipt: reads zone progress and worked acres, zones in id order; an unzoned run says so instead of drawing an empty mask; renders worked versus planned acres and per-zone bars.

Covers [[src/_astro/tests/coverage-receipt.test.ts]] with 9 tests.

## crew-plan

Verifies contractor quote table: maps each quoted service and finds the cheapest week; marks booked days and open capacity days; flags injuries, illness and leave.

Covers [[src/_astro/tests/crew-plan.test.ts]] with 32 tests.

## crop-plan

Verifies fieldStress: flags cold soil, low water, blocked traffic and compaction; omits missing values and only marks water low or high with a band; marks high water when the band upper bound is exceeded.

Covers [[src/_astro/tests/crop-plan.test.ts]] with 50 tests.

## dairy-plan

Verifies tank band: maps the display bands at their boundaries; labels never rely on color alone; reads the target, safe max and full dump from the observation.

Covers [[src/_astro/tests/dairy-plan.test.ts]] with 25 tests.

## day-clock

Verifies day clock: names the next phase and warns that evening crosses the Night tick; clamps a sleep to 30 days and to the season horizon; receipt reads the settled day result and omits empty deltas.

Covers [[src/_astro/tests/day-clock.test.ts]] with 4 tests.

## deadline-pin

Verifies hud deadline pin: pins the nearest dated deadline, late ones first; keeps severity, enabling tool and affected ids; an undated deadline sorts last instead of pretending to be due today.

Covers [[src/_astro/tests/deadline-pin.test.ts]] with 4 tests.

## decision-trace

Verifies decision trace domains: maps the documented tool families; falls back to other for unknown or empty names; returns no groups for no entries.

Covers [[src/_astro/tests/decision-trace.test.ts]] with 21 tests.

## drafts

Verifies action drafts: round-trips a draft under the action key; keeps drafts per action; survives corrupt stored text.

Covers [[src/_astro/tests/drafts.test.ts]] with 4 tests.

## entity-options

Verifies entity options: maps core entities to both key spellings; maps record kinds to id keys; maps compound lot keys.

Covers [[src/_astro/tests/entity-options.test.ts]] with 7 tests.

## evidence-card

Verifies EvidenceCard: shows the run id, outcome and a verified-artifacts badge; marks a report whose run artifacts are incomplete; says the gate summary is not reported when validity is absent.

Covers [[src/_astro/tests/evidence-card.test.ts]] with 13 tests.

## farm-board

Verifies farm board: renders acre-sized fields, herds, buildings, and selection; derives a species glyph per herd instead of a shared letter chip; shows a health band chip and worded alerts, with an accessible name.

Covers [[src/_astro/tests/farm-board.test.ts]] with 10 tests.

## farm-desk

Verifies farm desk freshness: is live when the build stamp matches the session; turns stale when the phase moved past the build; says the build time is unpublished instead of guessing.

Covers [[src/_astro/tests/farm-desk.test.ts]] with 18 tests.

## farm-plan-panel

Verifies farmPlanSummary: is absent when no plan is filed; labels the original filing and totals the planned acreage; names the revision and the plan it supersedes.

Covers [[src/_astro/tests/farm-plan-panel.test.ts]] with 4 tests.

## farm-summary

Verifies farm HUD: shows the resolved ruleset instead of a static Standard badge; full fidelity carries no withheld-record warning; says the ruleset is not reported rather than guessing Standard.

Covers [[src/_astro/tests/farm-summary.test.ts]] with 12 tests.

## field-companion

Verifies field companion ribbon: lists fields carrying a companion with their id; renders nothing without a companion field; shows the companion and the grazing/termination actions.

Covers [[src/_astro/tests/field-companion.test.ts]] with 6 tests.

## field-desk-hints

Verifies field desk agronomy hints: explains why a field is blocked; falls back when no trafficability reason is published; does not flag trafficability when the field is passable.

Covers [[src/_astro/tests/field-desk-hints.test.ts]] with 20 tests.

## field-ops-plan

Verifies stoneSurvey: verdicts on load versus ceiling and computes hours at 3 ac/h; empty state when no survey is reported; refuses a broadcast crop and points at an alternative.

Covers [[src/_astro/tests/field-ops-plan.test.ts]] with 8 tests.

## field-stand-card

Verifies FieldStandCard: shows the replant badge only when the engine flag is true; warns on crust loss above 20 percent, not at 20; labels the weather outlook as an estimate with units.

Covers [[src/_astro/tests/field-stand-card.test.ts]] with 14 tests.

## finance-plan

Verifies loanRows: maps the terms a loan reports; omits terms that are not reported; ignores records that are not loans.

Covers [[src/_astro/tests/finance-plan.test.ts]] with 35 tests.

## flower-cull-tray

Verifies flower cull tray: keeps only cull flower lots and publishes bunches, value and cost; reads a disposal cost from the ledger posting that carries it; offers lot actions ahead of unrelated ones and prefills declared keys.

Covers [[src/_astro/tests/flower-cull-tray.test.ts]] with 3 tests.

## format

Verifies honesty formatter: money keeps its basis and never renders a non-finite value; quantities carry a unit and refuse to print NaN; ages name the day instead of guessing freshness.

Covers [[src/_astro/tests/format.test.ts]] with 5 tests.

## game-a11y

Verifies game accessibility: metric gauge exposes a readable value text; timeline spells out the tone for screen readers; journal panel marks the active list as a live region.

Covers [[src/_astro/tests/game-a11y.test.ts]] with 5 tests.

## game-actions

Verifies guided farm action catalog: derives only missing required inputs and uses live crop options; plans a call from the selected target and values; surfaces the lime rate and spreader instead of hiding them in JSON.

Covers [[src/_astro/tests/game-actions.test.ts]] with 31 tests.

## game-desks

Verifies market depth: saleable lots show quality, quote and a sell affordance; saleable lots explain an empty board; buyer board lists standing, fee bands and elevator queue.

Covers [[src/_astro/tests/game-desks.test.ts]] with 38 tests.

## game-feedback

Verifies farm feedback: detects cash, message, alert, and clock changes; reports no change for identical snapshots; handles a missing side.

Covers [[src/_astro/tests/game-feedback.test.ts]] with 4 tests.

## game-flows

Verifies game flow primitives: preview panel tags estimates and keeps line states; settlement ticket totals to net and labels its state; market board shows quote, change, holding and sell affordance.

Covers [[src/_astro/tests/game-flows.test.ts]] with 4 tests.

## game-plan

Verifies guided farm plan: adds, counts, and flattens calls; removes an entry; reorders entries.

Covers [[src/_astro/tests/game-plan.test.ts]] with 11 tests.

## game-suggestions

Verifies guided farm suggestions: suggests planting an empty field; suggests harvesting a mature field; suggests tending a herd.

Covers [[src/_astro/tests/game-suggestions.test.ts]] with 23 tests.

## game-ui

Verifies game ui primitives: status card shows title, status, hint and actions; alert row keeps the event identity, severity and way out; alert row offers an Open button for the enabling tool.

Covers [[src/_astro/tests/game-ui.test.ts]] with 18 tests.

## glossary

Verifies glossary: searches term, aliases and definitions; filters by category; matches an exact term or alias.

Covers [[src/_astro/tests/glossary.test.ts]] with 15 tests.

## grid-telemetry

Verifies grid telemetry: projects world identity without inventing a world id; maps settled zone quality by field and zone, heaviest first; renders the LOD badge and per-zone gauge from published values.

Covers [[src/_astro/tests/grid-telemetry.test.ts]] with 7 tests.

## growth-stage

Verifies growth stage: maps engine stage words onto bands, most advanced first; a flowering stage that also names a vegetative code stays flowering; an unknown stage is left unbounded instead of guessed.

Covers [[src/_astro/tests/growth-stage.test.ts]] with 5 tests.

## harvest-attribution

Verifies fieldIdOf: prefers a field-like key in fields; reads a field id from links; returns nothing when no field is referenced.

Covers [[src/_astro/tests/harvest-attribution.test.ts]] with 16 tests.

## haul-plan

Verifies haul plan: maps delivery status to the next chain stage; estimates gross, handling and net; offers drying from the engine moisture dock.

Covers [[src/_astro/tests/haul-plan.test.ts]] with 6 tests.

## herd-plan

Verifies herd sections: groups reported values into health, feed, reproduction, production and housing; keeps sections but leaves rows empty when nothing is reported; is empty when breeding, calving and lactation are absent.

Covers [[src/_astro/tests/herd-plan.test.ts]] with 63 tests.

## hints

Verifies action hints: returns a curated hint by action id; falls back to the tool name; labels read-only tools.

Covers [[src/_astro/tests/hints.test.ts]] with 4 tests.

## history-rollback

Verifies rollback panel: shows the session fields the view proves; lists committed snapshots newest first with the latest marked; names the branch source and keeps branching a practice action.

Covers [[src/_astro/tests/history-rollback.test.ts]] with 6 tests.

## inbox-card

Verifies inbox dismissals: a message dismissed in one session stays hidden there; switching session id shows it again instead of leaking the dismissal.

Covers [[src/_astro/tests/inbox-card.test.tsx]] with 1 tests.

## info-desk

Verifies info desk workbench: inbox is the default and keeps advice age and confidence; consult reply card keeps the specialist, fee, reply day and conflict; town board ranks by the published band and names its speakers.

Covers [[src/_astro/tests/info-desk.test.ts]] with 8 tests.

## input-plan

Verifies nutrient gauges: reads N/P/K aliases and marks the band status; omits status when no band is reported; returns an empty object for fields with no pH data.

Covers [[src/_astro/tests/input-plan.test.ts]] with 18 tests.

## insurance-plan

Verifies policy choices: keeps only insurance, policy, certification and coverage records; warns when an appeal or filing deadline is within 14 days; warns when the policy has lapsed.

Covers [[src/_astro/tests/insurance-plan.test.ts]] with 6 tests.

## integrity-desk

Verifies integrity desk: boundaries tab names every mutation gate as not published; money tab renders the ledger, lender and carry-over projections; records tab keeps duplicate owners and names unpublished counts.

Covers [[src/_astro/tests/integrity-desk.test.ts]] with 14 tests.

## integrity-plan

Verifies navResidual: requires assets, liabilities and NAV together; passes when the residual is within one cent; fails when the residual exceeds one cent.

Covers [[src/_astro/tests/integrity-plan.test.ts]] with 31 tests.

## journal-panel

Verifies advisor standing chip: shows the band and the applied weighting for advice; accepts a standingBand detail and renders a band alone; renders nothing when the entry carries no standing.

Covers [[src/_astro/tests/journal-panel.test.ts]] with 8 tests.

## juice

Verifies juice policy: guided farm defaults to level 2 and milestones reach 3; manual stays quiet and the cockpit stays quieter; classes grow with the level and kind.

Covers [[src/_astro/tests/juice.test.ts]] with 3 tests.

## land-plan

Verifies parcelRows: maps tenure, rent, owner and expiry when reported; reads tenure from an owned flag; keeps the published soil class.

Covers [[src/_astro/tests/land-plan.test.ts]] with 8 tests.

## learnability

Verifies quest ladder: puts the first unfinished quest up front and keeps the rest back; has no next quest when everything is done; opens on the third day or after three chores.

Covers [[src/_astro/tests/learnability.test.ts]] with 5 tests.

## lease-plan

Verifies lease choices: keeps only lease, agreement, easement, rental and tenancy records; keeps lease sessions and narrows to one lease id; maps rounds, latest offer, band, trade block and actions.

Covers [[src/_astro/tests/lease-plan.test.ts]] with 9 tests.

## lime-card

Verifies lime card projections: reads the published lime advisory from a field; gives a plain verdict for each pH state; prefills the guided lime action with field, rate and spreader.

Covers [[src/_astro/tests/lime-card.test.ts]] with 8 tests.

## log-panel

Verifies log line parsing: parses JSON logger records into structured rows; keeps non-JSON and unknown-level lines readable.

Covers [[src/_astro/tests/log-panel.test.ts]] with 2 tests.

## lot-quality

Verifies lot quality: explains each deduction with a reason; omits absent factors instead of inventing them; names flower detail as not published instead of inventing it.

Covers [[src/_astro/tests/lot-quality.test.ts]] with 27 tests.

## machine-dossier

Verifies machine dossier: maps present machine fields into a dossier; reads nested record fields and linked service records; omits absent values instead of inventing them.

Covers [[src/_astro/tests/machine-dossier.test.ts]] with 33 tests.

## machine-plan

Verifies machine plan: maps machine context entries; warns about critical condition and out-of-service machines; warns before selling and before an unnecessary repair.

Covers [[src/_astro/tests/machine-plan.test.ts]] with 4 tests.

## macro-split

Verifies input price split: catalog rows show the base price and never a beta or quote; nested tool payload details do not fabricate a per-product split; flat published details overlay the catalog base exactly.

Covers [[src/_astro/tests/macro-split.test.ts]] with 4 tests.

## manure-plan

Verifies carryPreviewedArgs: carries snow cover and frozen ground under the tool names; never relabels a setback distance into feet; is empty when the tool exposes none of the previewed keys.

Covers [[src/_astro/tests/manure-plan.test.ts]] with 19 tests.

## market-teach

Verifies price position: reads an above-base change as up with a base-relative percent; reads a below-base change as down; reads a zero change as flat at base.

Covers [[src/_astro/tests/market-teach.test.ts]] with 29 tests.

## memory-notebook

Verifies memory notebook desk: shows notebook sections with counts and the latest stamp; surfaces archive overflow with a count; lists archive entries with reason and stamp.

Covers [[src/_astro/tests/memory-notebook.test.ts]] with 10 tests.

## negotiation-plan

Verifies negotiation band and response: the band is read only from published fields; a counter inside the band is not held; a counter outside the band is a held finding.

Covers [[src/_astro/tests/negotiation-plan.test.ts]] with 9 tests.

## night-close

Verifies night close rows: keeps the engine order and blocks on unreviewed critical delegation; reads the settled day result and automation executions; renders nothing without a context.

Covers [[src/_astro/tests/night-close.test.ts]] with 3 tests.

## nightly-evidence

Verifies nightly harness evidence: names the four nightly facts it cannot show; points at the CLI artifacts instead of implying a stored result; carries no nightly verdict of its own.

Covers [[src/_astro/tests/nightly-evidence.test.ts]] with 3 tests.

## nursery-card

Verifies NurseryCard: shows readiness, plugs, night band and the establishment estimate; warns at a frost gate and keeps the reason for absent values; explains an empty nursery and quiet alerts.

Covers [[src/_astro/tests/nursery-card.test.ts]] with 7 tests.

## office-links

Verifies office links: finds records referenced by the selection; finds records whose fields reference the selection id; filters mentions by record id.

Covers [[src/_astro/tests/office-links.test.ts]] with 5 tests.

## outcome-banner

Verifies OutcomeBanner: ok outcome says done and stays a quiet status; held outcome frames a refusal as the guard holding; held covers the expected guard codes.

Covers [[src/_astro/tests/outcome-banner.test.ts]] with 26 tests.

## owner-day-side-income

Verifies owner day and side income catalog: custom-job and ancillary tools are in the guided catalog; people desk renders the owner; side income lists published custom-work offers with their cap.

Covers [[src/_astro/tests/owner-day-side-income.test.ts]] with 4 tests.

## perennial-plan

Verifies block choices: keeps perennial, orchard, vineyard and block records; warns when a juvenile block is not bearing; warns on a cold forecast in the fields.

Covers [[src/_astro/tests/perennial-plan.test.ts]] with 14 tests.

## pest-plan

Verifies pest groups: groups pest-domain records by kind and keeps scalar fields; flags pressure above the threshold with readable text; flags pressure near the threshold.

Covers [[src/_astro/tests/pest-plan.test.ts]] with 49 tests.

## play-screen-session-reset

Verifies play session switch: changing the session in the URL clears the staged batch and the open tool form; the fresh session lists its tools again.

Covers [[src/_astro/tests/play-screen-session-reset.test.tsx]] with 1 tests.

## play-screen-staged-batch

Verifies staged batch cap: staging up to MAX_PLAN_CALLS calls fills the plan; the next Stage call is disabled, explains the cap and refuses to grow the batch.

Covers [[src/_astro/tests/play-screen-staged-batch.test.tsx]] with 1 tests.

## phase-style

Verifies phase style: gives a gradient and a glyph for every phase; turns meteorological season codes into words.

Covers [[src/_astro/tests/phase-style.test.ts]] with 2 tests.

## power-plan

Verifies power assets: parses power, fuel, tank, winter diesel, status and backup fields; omits absent values instead of inventing them; keeps record power assets and ignores cost-like power numbers.

Covers [[src/_astro/tests/power-plan.test.ts]] with 18 tests.

## preview-ticket

Verifies groupPreviewDetails: groups keys by pattern in the fixed group order; drops empty groups and tolerates missing details; humanizes the last dotted segment and removes Cents.

Covers [[src/_astro/tests/preview-ticket.test.ts]] with 9 tests.

## processing-plan

Verifies processing inputs: keeps processing records and parses their fields; does not offer processing line or batch records as raw inputs; lines accept only their published input ids.

Covers [[src/_astro/tests/processing-plan.test.ts]] with 18 tests.

## program-plan

Verifies program choices: keeps program-like kinds and drops the rest; keeps scalar fields only; warns on a near deadline and stays quiet far out.

Covers [[src/_astro/tests/program-plan.test.ts]] with 25 tests.

## provider-field

Verifies provider field: offers only live providers and links to settings; marks an unconfigured provider as unavailable; points Ollama at its address instead of API keys.

Covers [[src/_astro/tests/provider-field.test.tsx]] with 3 tests.

## recommendation

Verifies recommendation: takes the first suggestion whose action is available; skips a suggested action that is not available; falls back to the next quest action.

Covers [[src/_astro/tests/recommendation.test.ts]] with 6 tests.

## record-context

Verifies record live metrics: projects field observation values; projects herd, machine and worker values; returns nothing for unknown ids.

Covers [[src/_astro/tests/record-context.test.ts]] with 4 tests.

## release-panel

Verifies release panel: lists every gate, including conditional V10-V12, as not evaluated; run artifact rows keep their verifier and artifact reference; a failed gate reads fail, never pass, and stays in the missing chips.

Covers [[src/_astro/tests/release-panel.test.ts]] with 7 tests.

## route-query

Verifies run query: parses an empty query; parses a run and tab; drops an unknown tab.

Covers [[src/_astro/tests/route-query.test.ts]] with 10 tests.

## sale-estimate

Verifies sale estimate: itemizes the haircut and totals to net; shows the published factors in a base-to-net ladder; omits the haircut row at a full quote.

Covers [[src/_astro/tests/sale-estimate.test.ts]] with 8 tests.

## schema-form

Verifies schema form readOnly: locks a readOnly field so the engine ignores no typed input; locks a readOnly select too; keeps an ordinary field editable.

Covers [[src/_astro/tests/schema-form.test.ts]] with 3 tests.

## schema-form-entries

Verifies key/value entries: a string entry schema keeps numeric-looking text such as 00123; a number schema parses 42, and a string schema keeps "false" as text.

Covers [[src/_astro/tests/schema-form-entries.test.tsx]] with 1 tests.

## season-journey

Verifies SeasonJourney: marks the current season and shows the date and phase; labels the group for screen readers.

Covers [[src/_astro/tests/season-journey.test.ts]] with 2 tests.

## season-plan

Verifies entity choices: reads nested field crop and stage; reads herd flags and housing headroom; warns when planting an occupied field.

Covers [[src/_astro/tests/season-plan.test.ts]] with 11 tests.

## season-recap

Verifies buildSeasonRecap: builds every section from a full input; attributes served business slices to the money recap; reports missing score and context honestly instead of zero.

Covers [[src/_astro/tests/season-recap.test.ts]] with 17 tests.

## security-desk

Verifies security desk: empty desk states what is missing without inventing a meter; lists installed controls and open alarms from records; shows inbox theft notes when the session log has them.

Covers [[src/_astro/tests/security-desk.test.ts]] with 13 tests.

## sensor-plan

Verifies sensor rows: keeps sensor, station and probe records only; never invents a missing value; dates a last read from the published year and day.

Covers [[src/_astro/tests/sensor-plan.test.ts]] with 18 tests.

## settings-screen

Verifies the settings cards: provider key status and actions, plus the Ollama address, source, test and reset controls.

Covers [[src/_astro/tests/settings-screen.test.tsx]] with 4 tests.

## settlement-plan

Verifies priorityStack: orders every reported tier by rank; sums several records that report the same tier; returns nothing when no priority concept is reported.

Covers [[src/_astro/tests/settlement-plan.test.ts]] with 17 tests.

## settlement-preview

Verifies settlement preview: itemizes a quote and keeps the net row last; reads a nested settlement or ticket record; prefers flat keys over the same key in a nested record.

Covers [[src/_astro/tests/settlement-preview.test.ts]] with 19 tests.

## settlement-receipts

Verifies settlement receipts: receipt text is a single copyable line; board shows the persisted nets and names unpresisted lines; empty board is explicit rather than blank.

Covers [[src/_astro/tests/settlement-receipts.test.ts]] with 3 tests.

## sprayer-hygiene-card

Verifies sprayer hygiene card: shows the changeover requirement, cleanout cost line and rinsate drawer; keeps the register empty state when no sprayer exists.

Covers [[src/_astro/tests/sprayer-hygiene-card.test.tsx]] with 2 tests.

## telemetry

Verifies telemetry: counts events and stamps the first action and harvest once; parses a stored snapshot and rejects hostile values; summarises only recorded rows, with labels.

Covers [[src/_astro/tests/telemetry.test.ts]] with 3 tests.

## ticket-reconcile

Verifies ticket reconciliation: matches an identical net and posted amount; flags a mismatch with the two numbers; ignores status text and returns nothing without amounts.

Covers [[src/_astro/tests/ticket-reconcile.test.ts]] with 4 tests.

## tool-form-overrides

Verifies manage_sprayer form override: presents the sprayer verbs and defaults to status; hides fields the chosen action does not read; keeps the illegal rinsate choice explicit.

Covers [[src/_astro/tests/tool-form-overrides.test.ts]] with 3 tests.

## tool-labels

Verifies tool labels: turns read tools into player verbs; keeps unknown tool words but drops underscores; prefers the catalog label when the action exists.

Covers [[src/_astro/tests/tool-labels.test.ts]] with 4 tests.

## tool-schema

Verifies tool schema focus: splits camel case and snake case into words; collapses alias pairs to snake_case; keeps a camel key when no snake alias exists.

Covers [[src/_astro/tests/tool-schema.test.ts]] with 6 tests.

## use-focus-trap

Verifies useFocusTrap: focus moves into the dialog and Tab wraps at both ends; a dialog with no controls keeps focus on itself; closing restores the previous focus.

Covers [[src/_astro/tests/use-focus-trap.test.tsx]] with 3 tests.

## use-hotkeys

Verifies useHotkeys: a held key repeats nothing; advance and rest are blocked while a submission is in flight but help and tray still work; advance resumes after it settles; typing or a modal suppresses shortcuts.

Covers [[src/_astro/tests/use-hotkeys.test.tsx]] with 4 tests.

## use-store

Verifies useStore subscription stability: a store that notifies on subscribe does not loop.

Covers [[src/_astro/tests/use-store.test.ts]] with 1 tests.

## verification-panel

Verifies verification panel: projects pass, issue and pending outcomes with source labels; recognises outcomes by persisted fields, not record kind; lists check kinds from the verify action schema as plain words.

Covers [[src/_astro/tests/verification-panel.test.ts]] with 5 tests.

## virtual-history-runs

Verifies virtualized history and runs surfaces: the history desk windows transcript, timeline and inbox entries; a long run list windows and still opens a run; run-detail lists and decision-trace rounds window.

Covers [[src/_astro/tests/virtual-history-runs.test.tsx]] with 4 tests.

## virtual-journal-ai

Verifies virtualized journal, evidence, AI and handbook lists: long journal and inbox tabs window while a short inbox stays in flow; evidence rows and ids window; alerts, deadlines, recent runs and the glossary window; handbook search still narrows.

Covers [[src/_astro/tests/virtual-journal-ai.test.tsx]] with 10 tests.

## virtual-lists

Verifies virtualized record and tool lists: a records dialog renders one window while search and kind filters narrow it; a focused row stays visible; the tool index virtualizes; the log panel windows lines and auto-scroll follows only while enabled.

Covers [[src/_astro/tests/virtual-lists.test.tsx]] with 7 tests.

## virtual-market

Verifies virtualized market surfaces: commodity prices and a long inventory table window; records filter and select; a focused price control scrolls its list; contract book, receivables and negotiations window; buyer and destination rows window.

Covers [[src/_astro/tests/virtual-market.test.tsx]] with 11 tests.

## virtual-office-animals

Verifies virtualized office and animal record browsers: office records window with working search, kind filter, detail and focus; the animals desk windows and searches livestock records and fills the record page; herd board and herd history window.

Covers [[src/_astro/tests/virtual-office-animals.test.tsx]] with 10 tests.

## virtual-shop-actions

Verifies virtualized shop and action surfaces: product catalog and dealer machinery lists window and keep selection; the argument list windows while Add and search work; long multiselect options and value chips window and toggle or remove.

Covers [[src/_astro/tests/virtual-shop-actions.test.tsx]] with 6 tests.

## voice

Verifies farmhand voice: is deterministic for a day and phase; falls back to morning for an unknown phase; mentions money only when the delta is non-zero.

Covers [[src/_astro/tests/voice.test.ts]] with 4 tests.

## water-plan

Verifies waterSources: maps wells, river rights and pivots from scalar fields; returns nothing when no record looks like a water source; sums used and limit values and derives the percentage and remainder.

Covers [[src/_astro/tests/water-plan.test.ts]] with 40 tests.

## winter-wheat-card

Verifies winterWheatRows: keeps only winter wheat and reads the published vernalization readout; fills the harvest window from the crop catalog when the field omits it; renders the meter, the requirement basis and honest not-published rows.

Covers [[src/_astro/tests/winter-wheat-card.test.ts]] with 4 tests.

## wizard-smoke

Verifies wizard smoke matrix: all 14 guided wizards are covered; ${entry.name} renders without raw input traps.

Covers [[src/_astro/tests/wizard-smoke.test.tsx]] with 2 tests.

## wizard

Verifies wizard model: advances through steps and lands on preview; back walks from preview to the last step, then earlier steps; confirm only moves from preview to receipt.

Covers [[src/_astro/tests/wizard.test.ts]] with 4 tests.

## work-window-strip

Verifies work window strip: draws both ends of a wrap window with a today marker; names the next open day when the window is closed.

Covers [[src/_astro/tests/work-window-strip.test.ts]] with 2 tests.

## work-window

Verifies work window state: a wrap window is open across the year boundary; a wrap window closes into the new year; a closed wrap window reports the next open and days late.

Covers [[src/_astro/tests/work-window.test.ts]] with 7 tests.

## worker-plan

Verifies worker plan: maps crew records and availability flags; estimates base wage and warns about overtime and fatigue; handles a missing worker.

Covers [[src/_astro/tests/worker-plan.test.ts]] with 8 tests.

## operator-session

Verifies operator session exchange: extracts only the token fragment; exchanges the fragment once and never stores it; does nothing without a fragment token.

Covers [[src/_astro/tests/operator-session.test.ts]] with 6 tests.

