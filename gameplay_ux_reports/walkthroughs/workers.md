# Worker reports - verification walkthrough

> Verification of the 23 `gameplay_ux_reports/plan-prompt/workers-*.md` acceptance criteria against the current Guided Farm UI, server projection and engine tests. Evidence is cited by file and, where possible, symbol. `met` needs concrete evidence; `partial` names what exists and what is missing; `unmet` means nothing exists.

Shared surfaces referenced below: `src/_astro/src/components/game/people-desk.tsx` (PeopleDesk), `src/_astro/src/components/game/worker-task-wizard.tsx` (WorkerTaskWizard), `src/_astro/src/game/worker-plan.ts` (workerChoices, taskWageEstimate), `src/_astro/src/game/crew-plan.ts` (workerRoster, onboardingNote, taskQueue, absenceHints, trainingProgress), `src/_astro/src/components/game/action-dialog.tsx` (ActionDialog, Details -> Review), `src/_astro/src/components/common/game-flows.tsx` (ActionWizard, SettlementTicket, PreviewPanel), `src/_astro/src/game/action-catalog.ts` (DEFINITIONS, deriveInputs), `src/_astro/src/components/game/workforce-panel.tsx` (WorkforcePanel), `src/_astro/src/components/game/neighbours-desk.tsx` (NeighboursDesk), `src/_astro/src/components/game/office-dialog.tsx` (OfficeDialog desks), `src/_astro/src/islands/GameScreen.tsx` (recordTurnResult), `src/_astro/src/components/game/journal-panel.tsx` (TurnsTab, InboxTab, AlertsTab, DeadlinesTab), `src/_elysia/app/src/protocol.ts` (TurnContext, DeskViews), `src/_elysia/app/src/sessions/observation.ts` (buildTurnContext), `src/_elysia/app/src/sessions/manager.ts` (preview, isInformationalResult), `src/farmbench/engine/delegation.ts`, `src/farmbench/tools/registry/labor.ts`, `src/farmbench/tools/registry/delegation.ts`.

## workers-01-farm-owner.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Guided chores are human-labelled (`action-catalog.ts` DEFINITIONS), but `workforce-panel.tsx:130-143` labels its buttons with raw tool names (`hire_worker`, `manage_workforce`, ...) and no owner day surface exists |
| 2 | Expensive or irreversible action has a preview and confirmation | met | `action-dialog.tsx:101-118` Details -> Review -> "Do it"; dry-run via `manager.ts#preview`; owner tools are labor/field_work domains (`registry.ts:218-228`) |
| 3 | Result visible in journal/inbox and inspectable | partial | `GameScreen.tsx:390-420` records the turn and `journal-panel.tsx` TurnsTab shows the receipt details, but owner hours are never recorded; inbox takes only informational results (`manager.ts:205-214`) |
| 4 | Run an owner-only day without JSON or a tool name | partial | Owner chores are Guided and owner labour is unpriced (`labor.ts:465`), but no owner hours/budget surface exists and crew buttons show raw tool names |
| 5 | Owner always on crew, cannot be hired/fired/promoted | partial | Reserved id is rejected by `hire_worker` (`labor.ts:323-329`; `tests/unit/entity-readiness/workers-farm-owner.test.ts` FO-01), but the owner is absent from the crew: `observation.ts:658-675` projects only employed hired workers |
| 6 | 12-hour cap and fatigue visible and enforced | partial | Enforced and observed engine-side (`observe.ts:3462-3470` owner hours/fatigue; `workers-farm-owner.test.ts` FO-02/FO-05; `labor.ts` OWNER_OPERATOR_BANDS), but not projected (`protocol.ts:972-999`) or rendered |
| 7 | Owner labour unpaid in payroll, mints no wage expense | partial | Engine posts zero cost (`labor.ts:605-620`; `workers-farm-owner.test.ts` FO-03), but there is no payroll table - only an "Hourly payroll" chip summing hourly wages (`people-desk.tsx:424`) |
| 8 | Certification exemption explained, not for hired workers | partial | Owner bypass exists engine-side (`verification.ts:187,246`), but no UI explains it and hired-worker cert gates are shown only as codes |
| 9 | Span of control visible and blocks delegation when full | partial | Enforced (`delegation.ts:36` owner span 10, `:203` refusal; `hire_worker` HEADCOUNT_EXCEEDED `labor.ts:330-339`) and observed (`workers-farm-owner.test.ts` FO-05 directReports), but nothing shows `4 / 10` |
| 10 | Injured worker's queued task can be reassigned | partial | Reassignment hints list absent workers' open tasks as reassignable (`people-desk.tsx:790-827`; `crew-plan.ts:355-394`; `src/_astro/tests/crew-plan.test.ts`), and delegate tools are reachable, but there is no one-click reassign |
Notes: Engine has owner hours, span, direct reports and zero-cost labour; the UI has no owner card, day ring, payroll row or explanation.

## workers-02-foreman.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Hire is a Guided label (`action-catalog.ts:290-295`) and the Guided task wizard assigns chores, but promote/review/policy are only in the raw tool index |
| 2 | Expensive or irreversible action has a preview and confirmation | met | `action-dialog.tsx:101-118` Review + confirm; labor domain is dry-runnable (`registry.ts:218-228`) via `manager.ts#preview` |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal records every turn (`GameScreen.tsx:390-420`) and PeopleDesk record details show worker data, but review backlog and policy results are not inspectable anywhere |
| 4 | Hire or promote a foreman without JSON or a tool name | partial | Hire is labelled, but no role field renders in the dialog (no required args, `deriveInputs` `action-catalog.ts:620-649`) and `promote_worker` (`labor.ts:769`) is specialist-only |
| 5 | Span of five visible and enforced | partial | Enforced (`delegation.ts:39,193-206`) and tested (`workers-foreman.test.ts` FW-06), but no `3 / 5` display anywhere |
| 6 | Allowed and blocked task lists shown before assignment | partial | Published in the observation (`observe.ts:3451-3452`) and documented in `assign_task` text (`labor.ts:1133`), but not projected (`protocol.ts`) or rendered |
| 7 | Review authority granted only through a policy dialog with effects explained | unmet | `set_autonomy_policy` is a raw tool (`labor-performance.ts:69`); no dialog, threshold slider or explanation exists |
| 8 | Without a policy, review refused with the enabling action | partial | Engine refuses and is tested (`workers-foreman.test.ts` FW-02), but the UI does not surface the refusal or enabling action |
| 9 | Critical unreviewed work fails closed and is visible | partial | Night alert text is emitted (`observe-views.ts:3348-3354`) and shows in the Alerts tab as plain text (`journal-panel.tsx` AlertsTab), but there is no backlog card or Review action |
| 10 | Auto-verify only approves above the configured score | partial | Engine rule (`delegation.ts:219,264,343`) and tests (`tests/unit/engine/worker-performance.test.ts`), but no UI exposes the threshold or its effect |
Notes: Engine delegation rules are well tested; the player-facing foreman layer (card, span, policy, review queue) is absent.

## workers-03-equipment-operator.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Hire is a Guided label and field operations are Guided, but the crew panel still exposes raw tool-name buttons (`workforce-panel.tsx:12-17`) |
| 2 | Expensive or irreversible action has a preview and confirmation | met | `action-dialog.tsx:101-118` Review + confirm; labor domain dry-runs through `manager.ts#preview` |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal receipt records the turn (`GameScreen.tsx:390-420`), PeopleDesk shows the worker record, but pay/fatigue details are dropped to code/message lines |
| 4 | Hire an operator and assign a tractor task without JSON or a tool name | partial | Hire labelled (but no role field rendered); tractor work via `crop-season-wizard.tsx`/`machine-care-wizard.tsx`; no operator picker beyond free text |
| 5 | Hiring with no role chosen produces an operator | met | `hire_worker` defaults `role` to `operator` (`labor.ts:340`); the Guided dialog renders no role input, so a bare confirm uses the default |
| 6 | Skill, wage, shift show valid ranges and reject outside values | partial | Engine validates skill 0.3-2.0 and catalog wage bands (`labor.ts:395-475`; `workers-equipment-operator.test.ts` EO-01) and the description states ranges, but Guided renders no fields so ranges are not visible there |
| 7 | Qualification checklist shown before assignment and blocks with reasons | partial | Engine gate `operatorQualifiedForOperation` and tests (`workers-equipment-operator.test.ts` EO-06, `workers-spray-hand.test.ts` SH-04), but the UI only sees a failed code |
| 8 | Spray needs both certs, haul skill+CDL or exemption, specialty work needs specialty | partial | Enforced and tested engine-side (`workers-spray-hand.test.ts` SH-02/SH-04, `workers-equipment-operator.test.ts` EO-06/EO-08), but the UI does not show the certificate set |
| 9 | Exhaustion at fatigue 90 blocks assignment and offers rest or reassignment | partial | Engine blocks (`assign_task` `labor.ts:1123-1160`) and `rest_worker` exists (`labor.ts:826`; `workers-equipment-operator.test.ts` EO-04), but no rest/reassign control is offered from the refusal |
| 10 | Overtime hours and 1.5x pay shown before and after | partial | WorkerTaskWizard warns "overtime may apply above 8 hours" (`worker-plan.ts:61`; `worker-task-wizard.tsx:104-114`) and the engine pays 1.5x (EO-05), but no overtime hours/pay are shown |
Notes: Hire/assign works at a basic level; the qualification, fatigue and overtime budget surfaces are missing.

## workers-04-field-worker.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Guided field actions plus the Guided task wizard exist, but the crew panel exposes raw tool names (`workforce-panel.tsx:130-143`) |
| 2 | Expensive or irreversible action has a preview and confirmation | met | `action-dialog.tsx:101-118`; labor/field_work dry-run via `manager.ts#preview` |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal records the turn (`GameScreen.tsx:390-420`), but a pending soil test and its later reading have no durable record; inbox takes only informational results (`manager.ts:205-214`) |
| 4 | Hire a field hand and assign scouting without JSON or a tool name | partial | Hire is labelled and `worker-task-wizard.tsx:11-27` offers `scouting_transect`, but no instruction or target is offered and hire renders no fields |
| 5 | Hours preview includes the onboarding multiplier | unmet | `onboardingNote` is a display-only ramp label (`crew-plan.ts:224-264`) and `taskWageEstimate` applies no ramp (`worker-plan.ts:55-68`); no preview shows the multiplier |
| 6 | Soil test pending up to three days with expected day, then inbox | partial | `soil_test` is a Guided action (`action-catalog.ts:130-137`) and the engine tracks pending tests with `availableAt`, but no pending queue/expected-day card is rendered and write results do not reach the inbox |
| 7 | Going over eight hours shows the fatigue consequence before commitment and recovers overnight | partial | Overtime warning at `worker-plan.ts:61`; night recovery `NIGHT_FATIGUE_RECOVERY_POINTS` is engine-side and tested (`workers-foreman.test.ts` FW-07); no fatigue-after preview |
| 8 | Blocked assignment names the reason and offers the next valid action | partial | ActionDialog shows the error and `language.ts#explainCode` explains the code, but no next-action buttons are offered |
| 9 | Injured or absent hands never silently drop queued work; stays visible and reassignable | partial | Task queue and reassignment hints exist (`people-desk.tsx:720-827`; `crew-plan.ts:355-394`; `crew-plan.test.ts`), but the hint has no reassign control |
Notes: The assign-task wizard is real; soil-test tracking, onboarding math and blocked-work recovery are not.

## workers-05-livestock-worker.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Feed/water/treat/collect are Guided (`action-catalog.ts:181-220`), but duty booking and attendance surfaces are raw or missing |
| 2 | Expensive or irreversible action has a preview and confirmation | met | `action-dialog.tsx:101-118`; labor/livestock dry-run via `manager.ts#preview` |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal records the turn and AnimalsDesk herd page shows herd fields, but duty completions and attendance are not projected or inspectable |
| 4 | Set a daily feed duty and see it executed on the duty timeline without JSON | partial | `manage_workforce` roster action exists (`workforce.ts`), but the Guided dialog has no fields to enter it (`deriveInputs`) and there is no timeline; duty records only appear in the PeopleDesk task queue table (`people-desk.tsx:720-788`) |
| 5 | Duty status (present, late, no-show) always visible and consequential | unmet | `observation.ts:658-675` projects no attendance; no UI shows present/late/no-show (engine attendance is tested in `workers-equipment-operator.test.ts` EO-03) |
| 6 | Bedding age shown with the seven-day welfare threshold before a loss | partial | `beddingAgeDays` exists in the observation (`observe.ts:1362-1363`), but it is not projected or rendered anywhere |
| 7 | Night work disclosed at assignment and followed by rest recommendation | partial | `night_check`/`lambing_watch` are in the wizard (`worker-task-wizard.tsx:12-13`) and night fatigue is charged (tested `workers-livestock-worker.test.ts` LW-03), but no disclosure or rest hint is shown |
| 8 | Missed chores stay on screen with a one-click path to cover | partial | Missed-duty alerts would render as plain text in `journal-panel.tsx` AlertsTab; no Cover now action exists |
| 9 | Player never sees a chore marked done that did not happen | partial | No chore timeline exists to mislabel; engine records are the only source and no UI verifies them |
Notes: Care verbs exist; the roster, attendance, bedding and night-work layers do not.

## workers-06-logistics-driver.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Haul & settle wizard exists (`haul-settle-wizard.tsx`), but the gate checklist and legal-limit explanations are absent |
| 2 | Expensive or irreversible action has a preview and confirmation | met | `action-dialog.tsx:101-118`; markets/labor dry-run via `manager.ts#preview` |
| 3 | Result visible in journal/inbox and inspectable | partial | `settlement-desk.tsx` Delivery queue and settlement Receipt are inspectable, but no load tracker exists and write results stay out of the inbox |
| 4 | Plan and send a legal haul without knowing what a CDL exemption is | partial | `haul-settle-wizard.tsx` (lot -> delivery -> schedule/haul/settle) and `haul-plan.ts` estimate; no gate explains licence, distance, axle or hours |
| 5 | Every blocked gate names a reason and a way forward | partial | Engine refusal codes are explained by `language.ts#explainCode`; there is no gate checklist with fix links |
| 6 | Queue wait and fuel reserve shown before commit | partial | `market-depth.tsx:323-360` shows elevator queue days/slots; machines carry no fuel in `observation.ts:647-657`, so no fuel reserve is shown |
| 7 | Rejected haul never loses the load or mints freight revenue | partial | Preview is a dry run (`manager.ts#preview`) and rejections return codes, but no UI or test shown here proves the rollback to the player |
| 8 | Hired driving and contractor hauling never conflated | partial | Contractor work is separate in `contractor-desk.tsx` and `action-catalog.ts` "Book a contractor", but the haul planner shows no contractor fork |
| 9 | Settlement ticket reachable from the load tracker and the records list | partial | Settlement Receipt exists in `settlement-desk.tsx` Selected ticket/contract and records list ids, but there is no load tracker to link from |
Notes: The haul/settle chain and settlement desk are real; the gate checklist, load tracker and fuel/queue planning are missing.

## workers-07-milker.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Collect is a Guided action (`action-catalog.ts:212-220`), but assigning a milker specialty requires the raw workforce tool |
| 2 | Expensive or irreversible action has a preview and confirmation | met | `action-dialog.tsx:101-118`; livestock domain dry-runs via `manager.ts#preview` |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal records the turn and AnimalsDesk herd page shows withdrawal clocks (`animals-desk.tsx:306,391`), but no milk check statement is rendered |
| 4 | Assign a milker and run a milking without JSON | partial | Milking via collect; specialty assignment only through `manage_workforce` raw form (`workforce.ts#setWorkerSpecialty`), no specialty chip |
| 5 | Parlor refuses without the specialty and says exactly what is missing | partial | Engine gate is tested (`workers-milker.test.ts` MK-01/MK-04: non-milker never reports parlorQualified) and `language.ts` explains the code, but the UI does not name the missing specialty before the call |
| 6 | Withdrawal hold visible on the milk lot, blocks sale with reason and release date | partial | Herd page shows "Withdrawal: N ticks left - milk and meat are held" (`animals-desk.tsx:119`), but there is no milk-hold banner, lot-level hold or release date/sell block |
| 7 | Tank temperature and SCC visible before the milk check, with effect explained | unmet | No tank gauge, SCC or dairy projection exists in the UI (`protocol.ts` DeskViews has no dairy view) |
| 8 | Missed milking shown as missed and its consequence recorded | partial | Engine tracks session-granular misses (`workers-milker.test.ts` MK-09), but no schedule strip or missed-block UI exists |
| 9 | No screen invents a separate milker wage band | met | Wage is the role-based `wageCentsPerHour` (`workforce-panel.tsx:114`; `observation.ts:665`); specialty is a seam (`workforce.ts`), no separate band is displayed |
Notes: Milking is specialty-gated in the engine and withdrawal is partially visible; the parlor, tank, schedule and milk check are absent.

## workers-08-stockperson.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Herd status and diagnostic are Guided (`action-catalog.ts:221-267`), but stockperson assignment is a raw tool |
| 2 | Expensive or irreversible action has a preview and confirmation | met | `action-dialog.tsx:101-118`; livestock/labor dry-run via `manager.ts#preview` |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal receipt and herd page (`animals-desk.tsx:328`) show fields, but diagnostic history and task attribution are not kept |
| 4 | Assign a stockperson and run a body condition check without JSON | partial | Specialty via raw `manage_workforce` (`workforce.ts`); herd diagnostic Guided, but no body-condition task surface |
| 5 | Each health task shows who did it, when, and the resulting reading | partial | Herd page shows readings from herd fields, but no task list records who did it or when |
| 6 | Quarantine or biosecurity breach has visible herd consequence and recovery | partial | `quarantine` is Guided (`action-catalog.ts:231-238`) and biosecurity fines are tested (`tests/biosecurity-fine.test.ts`), but no breach card or recovery action exists |
| 7 | Missing specialty blocks with a specific reason and next step | partial | Engine gate and test (`workers-livestock-worker.test.ts` LW-02), but the UI only shows the code, not Assign/Hire/Train |
| 8 | Diagnostics visible before a health issue becomes a loss | partial | Herd diagnostic action and herd page exist, but no trend/diagnostics panel with bands |
| 9 | The stockperson never appears with a separate wage band | met | Wage is the role-based `wageCentsPerHour` (`observation.ts:665`); specialty is a seam, and no separate band is rendered |
Notes: Health verbs exist; the task list, diagnostics panel, quarantine pen and biosecurity checklist are missing.

## workers-09-spray-hand.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Spray is Guided (`action-catalog.ts:72-81`), but certification is only in the tool index |
| 2 | Expensive or irreversible action has a preview and confirmation | partial | Spray is field_work (dry-run), but `apply_certification` is certification domain (no dry run, `manager.ts:690-698` DRY_RUN_UNSUPPORTED) |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal receipt records it; certification records are inspectable in the Certification desk, but spray outcomes (drift, pressure delta) are only code lines |
| 4 | Certify a hand and send a compliant spray without JSON | partial | Certification via tool index + schema form (`certification.ts:81`, specialist dialog renders optional fields); spray dialog has only field/machine/operator, no product/rate |
| 5 | Both certificates required and the missing one named before the order binds | partial | Engine gates tested (`workers-spray-hand.test.ts` SH-02/SH-04), but the UI does not name the missing certificate before binding |
| 6 | Label card states rate, pre-harvest, re-entry, plant-back and buffer in plain language | unmet | No label card exists; spray dialog cannot even express product/rate |
| 7 | Wind, neighbours, hives and calibration visible before confirm | unmet | No wind/hive/calibration surface in the spray flow; `weather-card.tsx` is Manual-only and shows a forecast |
| 8 | Drift event produces a visible complaint and a repair path | partial | Complaint counts appear as neighbour hints (`neighbours-desk.tsx:127-132`) and `respond_to_complaint` exists (`community.ts:1748`), but no complaint card or standing delta is shown |
| 9 | Refused spray consumes no chemical and mints no crop quality | partial | Engine rejects before effects and is tested (`workers-spray-hand.test.ts` SH-01), but there is no UI proof or receipt |
| 10 | Exam cost, attempts, cooldown and result are all shown | partial | PeopleDesk Training & exams shows attempts and retry day (`people-desk.tsx:829-874`; `crew-plan.ts:396-446`), but fee, chance and result are not shown |
Notes: Spray gates are strong engine-side; the certification badges, label card, conditions gate and PPE checklist are missing.

## workers-10-machine-operator-specialty.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Harvest/crop operations are Guided; machine setup and operator binding are limited to free-text machine/operator fields |
| 2 | Expensive or irreversible action has a preview and confirmation | met | `action-dialog.tsx:101-118`; field_work/machinery dry-run via `manager.ts#preview` |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal receipt; EquipmentDesk fleet/dossier shows the machine, but loss/settings outcomes are dropped to code lines |
| 4 | Create, preview and run a harvest order without JSON | partial | `harvest` Guided action (`action-catalog.ts:101-110`) and `crop-season-wizard.tsx` exist, but no header/settings panel |
| 5 | Grounded, laid-up, cold or out-of-fuel machine blocked with a reason and a fix | partial | Engine pauses grounded machines (`workers-machine-operator-specialty.test.ts` MOS-02) and `observation.ts:647-657` carries `outOfService`, but no fuel/hours/laid-up state or fix action is shown |
| 6 | Header fit enforced and explained before the order can start | partial | Engine gate tested (`workers-machine-operator-specialty.test.ts` MOS-03); no header picker or explanation in the UI |
| 7 | Combine settings show their loss effect in the setup panel | unmet | No combine settings component or loss estimate exists |
| 8 | Capacity shortfall offers a priced contractor fallback | partial | Contractor desk shows quotes/capacity (`contractor-desk.tsx`; `crew-plan.ts:79-115`) and "Book a contractor" is Guided, but nothing ties a shortfall to a priced fallback |
| 9 | Engine hours, condition and service due visible on the machine card at all times | partial | EquipmentDesk Fleet/Selected asset/Machine dossier reads condition and hours/fuel when record facts carry them (`machine-dossier.ts:189-230`; `equipment-desk.tsx:642`), but the machines projection lacks hours/fuel (`observation.ts:647-657`) |
| 10 | Rejected orders consume no fuel or engine hours and mint no crop work | partial | Engine zero-progress on pause is tested (MOS-02), but no UI proof or receipt shows the rollback |
Notes: Fleet and machine dossier exist; the work-order builder, header picker, combine settings and loss estimate do not.

## workers-11-neighbour-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | NeighboursDesk quick actions expose trade/donate when available, but there is no Guided neighbour verb set and many actions stay in the tool index |
| 2 | Expensive or irreversible action has a preview and confirmation | partial | `action-dialog.tsx:101-118` Review + confirm exists, but community tools (trade, donate) are not dry-run capable, so Review shows DRY_RUN_UNSUPPORTED (`manager.ts:690-698`) |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal records the turn and NeighboursDesk shows updated neighbour records, but standing deltas and trade receipts are not durable |
| 4 | Trade with a neighbour and see standing affect the price without JSON | partial | Trade is a quick action in `neighbours-desk.tsx:370-388` and the standing band/outlook is shown (`:123-132`), but no price preview shows the standing adjustment |
| 5 | Neighbour and competing NPC farm never shown as the same entity | partial | Records are grouped by kind and the standings table has a Kind column plus separate chips (`neighbours-desk.tsx:234-266,390-469`), but there is no explicit "Competing farm" visual treatment |
| 6 | Complaint lowers standing visibly and offers a repair path | partial | Complaint count appears as a hint and `respond_to_complaint` exists, but no standing delta/history or repair card is shown |
| 7 | Lend/borrow creates a return obligation that stays visible | unmet | No lend/borrow surface or obligation banner exists in the dashboard |
| 8 | Shared elevator slot shows contention and fairness, cannot double-book | partial | Shared capacity table (`neighbours-desk.tsx:471-547`) and elevator queue (`market-depth.tsx:323-360`) exist, but no fairness view or booking confirmation |
| 9 | Rejected trade leaves inventory and cash unchanged | partial | Engine rejects trades without mutation, but no UI preview or test evidence is surfaced to the player |
Notes: The Neighbours desk now reads neighbour/competitor records and standing; history, price effects and lend/borrow are missing.

## workers-12-landlord.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Lease renewal wizard exists, but most lease lifecycle verbs remain in the tool index |
| 2 | Expensive or irreversible action has a preview and confirmation | partial | Lease creation/settlement are leases domain (dry-run), but `negotiate_lease` is community domain (no dry run) |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal receipt; LandDesk Lease files and lease obligations are inspectable, but offer rounds and standing changes are not |
| 4 | Compare all lease forms and sign one without JSON | partial | `lease-renewal-wizard.tsx` (Lease -> Term -> Review) opens the matching lease action (`lease-plan.ts#leasePlan`), but no side-by-side form comparison exists |
| 5 | Rent, risk sharing and standing effects previewed before signing | partial | `leasePlan` previews rent/term/days-left/warnings (`lease-plan.ts:121+`), but no worst/best case, risk sharing or standing delta |
| 6 | Every deadline on the calendar with an act-by date and an alert | partial | Deadlines tab lists deadlines (`journal-panel.tsx` DeadlinesTab) and `leasePlan` warns on days left, but there is no renewal calendar with act-by dates |
| 7 | Missed deadline or conservation breach has a visible consequence and recovery | partial | Engine clawback and late rent are tested (`workers-landlord.test.ts` LAND-07/LAND-09), but no lapse card or recovery action exists |
| 8 | Negotiation shows rounds, concessions, relationship weight and expiry | partial | Negotiation expiry appears in observation deadlines (`workers-landlord.test.ts` LAND-10), but no rounds/concessions UI exists |
| 9 | Crop-share, flex, cash and grazing leases visibly settle differently | partial | Engine settles forms differently (`workers-landlord.test.ts` LAND-05), but the UI lists lease fields generically |
| 10 | Rejected offer changes no cash, NAV or lease record | partial | Engine rejects without mutation (`workers-landlord.test.ts` LAND-01/LAND-04 negatives), but no UI shows the unchanged state |
Notes: LandDesk plus the renewal wizard are a real start; the landlord card, form comparison, negotiation room and renewals calendar are missing.

## workers-13-cooperative-representative.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Co-op tools are in the tool index; no co-op verbs are catalogued |
| 2 | Expensive or irreversible action has a preview and confirmation | partial | `join_coop`/`pay_coop_call` are finance (dry-run), but `deliver_to_coop` is community (no dry run) |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal receipt; co-op records appear in NeighboursDesk groups, but equity/patronage statements are only raw tool results |
| 4 | Join the co-op, deliver grain and see a premium without JSON | partial | Join/pay via tool index (finance tools), delivery via community tool; no premium display anywhere |
| 5 | Capital call shows amount, due date and consequence before acting | partial | `pay_coop_call` exists and deadlines may list a call, but no banner states amount/due/consequence |
| 6 | Co-op and competing NPC farm never conflated in any screen | partial | Grouped by record kind with separate competitor standings table (`neighbours-desk.tsx`), but no explicit counterparty kind labels |
| 7 | Missing a call or delivery has a visible penalty and recovery path | partial | Engine tested (`tests/coop-call.test.ts`), but no UI shows a penalty or recovery |
| 8 | Equity visible in a membership panel and reflected in farm value | partial | `get_coop_equity` is a tool; no membership panel; NAV inclusion is engine-side |
| 9 | A non-conforming lot cannot collect the premium | partial | Engine rule; no UI shows grade requirements or premium | 
Notes: Co-op actions exist as tools and records; the membership, call and patronage surfaces are missing.

## workers-14-elevator-buyer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | `grain-sale-wizard.tsx` and market/settlement desks cover much of the sale, but drying, negotiation and slot details stay in the tool index |
| 2 | Expensive or irreversible action has a preview and confirmation | met | `action-dialog.tsx:101-118`; markets domain dry-runs via `manager.ts#preview` |
| 3 | Result visible in journal/inbox and inspectable | met | Journal receipt (`GameScreen.tsx:390-420`) plus `settlement-desk.tsx` Selected ticket/contract with a settlement Receipt |
| 4 | Sell a lot and explain the net from the ticket without JSON | partial | `grain-sale-wizard.tsx` picks lot and channel; `market-depth.tsx` shows grade, moisture, net/unit and haircut; the itemized shrink/dockage ticket appears only after settlement |
| 5 | Moisture, grade, dockage and handling visible before commit | partial | Moisture/grade/haircut in `market-depth.tsx:95-140,193` and handling in `haulEstimate` (`haul-plan.ts:35-80`), but dockage and shrink are not itemized pre-sale |
| 6 | Operating hours and slot contention visible, no double-booking | partial | Elevator queue/slots in `market-depth.tsx:323-360`; no operating-hours display; double-booking prevention is engine-side |
| 7 | Standing affects terms and the effect is stated | partial | `buyerComparison` (`lot-quality.ts:290`) and buyer standing band are shown with an explanatory line (`market-depth.tsx:300-301`), but no explicit band-to-percent effect |
| 8 | A ticket cannot be replayed for a second payment | partial | Engine guards are tested (`tests/contractmarket-fixes-settlement-ticket.test.ts`, `tests/unit/anti-mint.test.ts`), but no Paid stamp or receipt guard is shown in the UI |
| 9 | A rejected or docked lot shows a specific reason and a next action | partial | `language.ts#explainCode` explains the code; no next-action buttons |
Notes: The sale/queue/settlement chain is the strongest counterparty surface so far; the itemized pre-sale ticket and slot calendar are missing.

## workers-15-food-bank.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | `donate` is reachable from Neighbours quick actions or the tool index, but no Guided donate flow exists |
| 2 | Expensive or irreversible action has a preview and confirmation | partial | Review + confirm exists (`action-dialog.tsx`), but donate is community domain (no dry run) so Review cannot preview it |
| 3 | Result visible in journal/inbox and inspectable | partial | Journal receipt; standing lives on the neighbour record, but no donation receipt is durable |
| 4 | Donate an unsellable sound lot without JSON | partial | `donate` tool (`community.ts:1380`) via quick action/tool index; no lot eligibility surface |
| 5 | Preview clearly states no cash is received | partial | Preview shows code/changed sections/primitive details (`manager.ts:670-735`), with no explicit no-cash statement |
| 6 | Unsafe or untraceable lot refused with a specific reason and recovery action | partial | Engine gates refuse; `language.ts` explains the code; no recovery action buttons |
| 7 | Donation produces a durable receipt and a standing change | partial | Standing updates on the neighbour record, but no donation receipt exists in `SessionDetail` |
| 8 | A donated lot cannot also be sold and never appears as a receivable | partial | Engine invariant; no UI shows the lot's donation state |
| 9 | Intake capacity is visible and enforced | partial | Capacity is engine-side; nothing is shown in the UI |
Notes: The donate tool exists; the safety checklist, non-cash preview and receipt are missing.

## workers-16-neighbour-orchard.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | NeighboursDesk shows the record and some quick actions, but spray-neighbour actions are not Guided |
| 2 | Expensive or irreversible action has a preview and confirmation | partial | Spray is field_work (dry-run) with Review + confirm, but trade/donate are community tools without dry run |
| 3 | Result in journal/inbox and inspectable | partial | Journal receipt and updated neighbour record; no standing history |
| 4 | See that Orchard Ridge is a sensitive crop and where it is | partial | Neighbour records and scalar fields render in NeighboursDesk (`neighbours-desk.tsx:158-229`; `records.ts:178-231`), so sensitiveCrop/distance can appear, but there is no dedicated card or map view |
| 5 | A spray near the orchard shows the buffer and wind check before commitment | unmet | No buffer/wind gate in the spray flow; engine drift gates exist only in tests (`workers-spray-hand.test.ts` SH-06) |
| 6 | Notification and complaint actions update standing visibly with a reason | partial | No notify tool exists in the engine; `respond_to_complaint` exists (`community.ts:1748`); the standing band is shown but no delta/history |
| 7 | A drift complaint offers a repair path | partial | Complaint hints (`neighbours-desk.tsx:127-132`) and the respond tool; no complaint card with standing loss |
| 8 | Neighbour shown as a working relationship, no home-life content | met | NeighboursDesk renders counterparty records with relationship text (`neighbours-desk.tsx:120-147`) and no persona or home-life surface exists |
Notes: The orchard is a generic neighbour record; buffers, wind warnings and standing history are missing.

## workers-17-neighbour-creek.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Manure spreading has a Guided wizard (`manure-spread-wizard.tsx`), but the creek-specific actions are generic |
| 2 | Expensive or irreversible action has a preview and confirmation | met | `action-dialog.tsx:101-118`; `apply_manure` and spray are field_work domain (dry-run) |
| 3 | Result in journal/inbox and inspectable | partial | Journal receipt and neighbour record; no water-rights or complaint record view |
| 4 | Applying manure near the creek shows the setback requirement before committing | partial | `manure-spread-wizard.tsx` previews the dry-run details and engine setbacks are enforced (`tests/manure-compliance.test.ts`), but `setbackChecks` (`manure-plan.ts:192`; `manure-plan.test.ts`) is not wired into the desk |
| 5 | A blocked application names the creek, distance and fix | partial | Engine refusal code/message reaches the journal; no named creek, distance row or fix button in the UI |
| 6 | Standing changes are visible with a reason | partial | Standing band shown on the neighbour record (`neighbours-desk.tsx`), but no delta or history with reasons |
| 7 | Water body shown as a counterparty with a working relationship, not a persona | met | NeighboursDesk lists it as a counterparty record with relationship text and no character voice (`neighbours-desk.tsx:120-147`) |
| 8 | No application near water can bypass the gate | partial | Engine hard block is tested (`tests/manure-compliance.test.ts`); the UI offers no override, but no gate row proves it to the player |
Notes: Setback enforcement is engine-side; the creek card, gate row and complaint history are missing.

## workers-18-neighbour-town.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | `donate` is reachable via quick actions/tool index; no town-specific Guided flow |
| 2 | Expensive or irreversible action has a preview and confirmation | partial | Review + confirm exists, but donate is community domain without dry run |
| 3 | Result in journal/inbox and inspectable | partial | Journal receipt and neighbour record; no receipt or history |
| 4 | Donate to Milltown and see produce gifts earn no cash | partial | Donate tool reaches the town record, but no preview says produce gifts are non-cash |
| 5 | Distance limit checked and explained before commitment | partial | Engine distance check; no distance row in the UI |
| 6 | Standing changes are visible and persist | partial | Standing is a scalar on the neighbour record and persists in state; no band/history view beyond the record list |
| 7 | Town donation clearly distinct from food-bank donation and from a sale | partial | Different neighbour records exist, but one generic donate tool and no destination cards |
| 8 | Rejected donations leave inventory unchanged | partial | Engine rejection semantics; no UI shows the unchanged lot |
Notes: Milltown is a neighbour record and donate is a tool; town events, receipts and the non-cash guarantee are missing.

## workers-19-landlord-hansen.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Lease renewal wizard plus LandDesk, but most lease verbs stay in the tool index |
| 2 | Expensive or irreversible action has a preview and confirmation | met | Signing/settling are leases domain (dry-run) through `action-dialog.tsx:101-118`; negotiation is reversible |
| 3 | Result in journal/inbox and inspectable | partial | Journal receipt; LandDesk Lease files and parcel table are inspectable; standing changes are not |
| 4 | Identify Hansen as the lessor behind a field and see the lease terms | partial | Parcel table has an Owner column and Lease files show rent/term/notice/obligations (`land-desk.tsx:368-490`; `land-plan.ts:140-200`), but no field -> lease -> lessor card |
| 5 | Renewal deadline visible with an act-by date and an alert | partial | `leasePlan` computes days left and warnings (`lease-plan.ts:121+`) and Deadlines tab lists deadlines, but no act-by calendar or alert |
| 6 | Standing changes with a reason and affects terms | partial | Engine tests (`workers-landlord.test.ts` LAND-02/LAND-03/LAND-06/LAND-09); no standing panel |
| 7 | Conservation restrictions and clawback risk explained before signing | partial | Easements table lists obligations (`land-desk.tsx:492`) and engine clawback is tested (LAND-07), but no clawback-at-risk preview |
| 8 | Rent posts once and appears in the farm's finances | partial | Engine settlement tested (LAND-05/LAND-09) and LandDesk shows lease obligations; no rent ledger card |
| 9 | A missed deadline has a visible consequence and a recovery path | partial | Engine-side only; no lapse card or recovery action |
Notes: LandDesk and the renewal wizard show real lease data; the lessor card, standing panel and renewals calendar are missing.

## workers-20-processor.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | `processing-batch-wizard.tsx` is Guided for sending a lot, but shelf and receivables actions stay in the tool index |
| 2 | Expensive or irreversible action has a preview and confirmation | met | `action-dialog.tsx:101-118`; `send_to_processing` is markets domain (dry-run) |
| 3 | Result in journal/inbox and inspectable | partial | Journal receipt and ProcessingDesk records; no shelf or receivable record |
| 4 | Send a lot to processing and understand payout and pickup date without JSON | partial | Wizard shows input/quantity/expected output/shelf life (`processing-plan.ts:112+`), but no payout or pickup date |
| 5 | Finished goods show an expiry countdown and are blocked from sale when spoiled | partial | Holdings list shows product and quantity; shelf life only if a field carries it; no shelf, countdown or blocked sale |
| 6 | Processor standing changes with welfare and quality events and affects terms | partial | Engine-side welfare-to-standing; no processor projection or card |
| 7 | A receivable is dated and collected once | partial | Engine ledger/records only; no receivable tracker |
| 8 | A spoiled or rejected lot never becomes cash | partial | Engine rule; no UI shows the spoilage state |
| 9 | Processor shown as a counterparty, not a persona | partial | Only a record id appears in records; no counterparty card and no persona either |
Notes: The batch wizard is real; the shelf, expiry, receivables and standing views are missing.

## workers-21-regulator.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Compliance tools are in the tool index; no compliance verbs are catalogued |
| 2 | Expensive or irreversible action has a preview and confirmation | partial | Inspections are labor (dry-run), but filings are compliance domain (no dry run) |
| 3 | Result in journal/inbox and inspectable | partial | Journal receipt and Certification/Programs desks show records; violation cards are not durable |
| 4 | See standing, file a report and understand the cost without JSON | partial | Regulator standing is computed (`observe-views.ts` regulatorStandingView) but not projected or rendered; filing is a raw tool |
| 5 | A violation names its cause, severity, fine and fix | partial | Records list ids with a detail string and alerts are plain text (`journal-panel.tsx` AlertsTab); no violation card |
| 6 | Standing visibly affects prices, terms or the insurance rider | partial | Engine effects exist; no standing panel or rider effect view |
| 7 | Late filings and inspections have visible consequences and recovery actions | partial | Deadlines tab shows text; no File now or re-inspection action |
| 8 | A resolved violation is not double-counted | partial | Engine dedupe; no UI shows the single charge |
| 9 | Regulator presented as a working counterparty with no persona | partial | Records only; no counterparty card and no persona |
Notes: Compliance runs through raw tools and records; the compliance center, violation card and standing panel are missing.

## workers-22-input-supplier.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Shop -> Inputs order button exists (`shop-dialog.tsx:149-191`), but the order dialog renders no quantity/supplier fields (`deriveInputs` `action-catalog.ts:620-649`) |
| 2 | Expensive or irreversible action has a preview and confirmation | partial | Review + confirm exists, but `order_input` is inputs domain (no dry run), so Review shows DRY_RUN_UNSUPPORTED |
| 3 | Result in journal/inbox and inspectable | partial | Journal receipt; order settlement is a write result and never reaches the inbox (`manager.ts:205-214,843`) |
| 4 | Supplier card shows standing as word + icon + number and explains what moves it | unmet | No supplier view exists; the Inputs tab is a flat product list (`shop-dialog.tsx:149-191`) |
| 5 | Quote shows every price line and bulk tier before purchase, estimate vs settled | partial | Input prices in `market-desk.tsx:350` and `get_input_market` in the tool index, but no quote panel with bulk tier or estimate labels |
| 6 | Delivery is trackable and a partial fill shows filled vs unavailable units | partial | `pendingInputs` exists in the observation (`observe-views.ts:2910`) but `protocol.ts` never projects it; no delivery chip |
| 7 | Cancelling shows refund, fee and standing change, and posts once | partial | `cancel_input_order` exists (`inputs.ts:492`); no UI surfaces the order id, refund or fee |
| 8 | Stock-out, strike, partial fill and no-cash each name a next valid action | partial | Engine market data (`rationingPct`, `substitutes`, `strikeExpected`, `priceShockApplied`) exists, but nothing renders it |
| 9 | Seed cannot be planted before delivery and the UI says why | partial | Engine delivery rule is documented (`inputs.ts:163`) and the plant hint says seed must be in inventory (`hints.ts:4-5`), but no delivery day is shown |
| 10 | Delivery and price-shock events land in the Inbox and stay inspectable | partial | Inbox accepts informational tools only; pending deliveries are not projected or shown |
| 11 | Keyboard-only, reduced motion and color-independent standing | partial | Focus trap and Escape exist (`action-dialog.tsx`; `use-focus-trap`), money formatting exists, but no standing UI and no reduced-motion handling for deliveries |
Notes: The shop can start an order, but the Guided dialog cannot enter a quantity and there is no supplier, quote or delivery surface.

## workers-23-flower-cutting-crew.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without reading JSON or a tool name | partial | Harvest is Guided (`action-catalog.ts:101-110`), but cooler moves and PPE purchase stay in the tool index |
| 2 | Expensive or irreversible action has a preview and confirmation | partial | Harvest is field_work (dry-run), but `buy_ppe` is compliance domain (no dry run) |
| 3 | Result in journal/inbox and inspectable | partial | `recordTurnResult` (`GameScreen.tsx:390-420`) keeps only code/message, so the cut settlement numbers have no pass card |
| 4 | Hire or use owner labour, cut a flower block and move bunches to the cooler | partial | Harvest is Guided; `hold_flowers` is a `manage_storage` action in the tool index; no owner-labour control |
| 5 | Per-cut hours and wage shown before as estimates and posted once after as settled | partial | WorkerTaskWizard shows hours and base wage estimate (`worker-plan.ts:55-68`), but the settled cut pay is dropped from the result |
| 6 | Only a qualified cutter can be bound, and the UI explains why | partial | Engine gate (`tests/cut-hours.test.ts`; `workers-*` specialty tests), but no crew picker marks qualification |
| 7 | PPE and heat gates visible, actionable and honest | partial | Engine PPE gate is tested (`tests/owner-labour.test.ts` EB-070) and `buy_ppe` exists (`compliance.ts:953`), but no UI shows them |
| 8 | No-show, shift-cap, fatigue and cooler-full failures each offer a next action | partial | Engine codes exist and `language.ts` explains them; no next-action buttons |
| 9 | Hired and owner labour show honest costs side by side | unmet | No owner-labour alternative control exists |
| 10 | Crew panel shows fatigue, hours, PPE and pay for each worker | partial | `people-desk.tsx:232-289` shows a fatigue gauge, morale, certifications and wage; hours today and PPE are missing from `observation.ts:658-675` |
| 11 | Flow works keyboard-only with reduced motion | partial | Dialogs trap focus and Escape closes (`action-dialog.tsx`; `use-focus-trap`), but no reduced-motion handling exists in the crew surfaces |
Notes: Crew/cut verbs exist; the cut preview, pass card, payroll, cooler and PPE panels do not.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`): crew readiness + worker cards; counterparty standing; contractor shelf/peak marker; consult reply card; delegation board.
- **Still open:**
  - all 23 sub-reports remain open (23 in-progress); the walkthrough's own tables count 19 met, 184 partial and 11 unmet criteria.
  - Engine has owner hours, span, direct reports and zero-cost labour; the UI has no owner card, day ring, payroll row or explanation.
  - Engine delegation rules are well tested; the player-facing foreman layer (card, span, policy, review queue) is absent.
  - Hire/assign works at a basic level; the qualification, fatigue and overtime budget surfaces are missing.
  - The haul/settle chain and settlement desk are real; the gate checklist, load tracker and fuel/queue planning are missing.
  - Milking is specialty-gated in the engine and withdrawal is partially visible; the parlor, tank, schedule and milk check are absent.
  - Health verbs exist; the task list, diagnostics panel, quarantine pen and biosecurity checklist are missing.
  - ...and 17 more per-report Notes lines in the walkthrough above.
- **Verification:** spot-checked in source: `people-desk.tsx:1316` reads `readiness['crew']`; worker cards/crew readiness exist while the policy/review surfaces remain absent.
