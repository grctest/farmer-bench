# Grass-fed certification - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-04-grass-fed.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work: the grazing simulation is already deep - rest days, residual height, parasites, water share - but grass-fed certification pays against grain crop ids rather than livestock products, and the dashboard has no pasture board, grazing log, paddock map layer or grass-fed card to turn the rotation into a claim.

## What the prompt asks for

- Present grass-fed as a pasture-based livestock claim: enrolment gated on grazing and pasture state, grazing records persisted for audit, and a premium on eligible outlets.
- Make the evidence concrete: paddocks, grazing days, stocking, rotation notes and the herd involved.
- Show the premium where it is real and explain where it is not, disclosing honestly when the premium is carryover-only in a fresh run.
- Keep records, audit, suspension and the sale premium visible and recoverable.
- Teach the stewardship link: better pasture records support the claim and the player's understanding of the rotation.
- Guided Farm: a "Grass-fed claim" card in herd and pasture views, a grazing-record reminder, and a premium preview at the first livestock sale.
- Manual: Records → Certifications → Grass fed, pasture detail → Grazing log, More Tools certification and record entries, livestock sale screen.
- AI cockpit: the model's grazing checks, record calls, audit events and eligible-processor sales.
- Failure is non-destructive: not eligible, premium not active, missing record, ineligible outlet, audit suspension and duplicate application each explain the next action.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = raw data or a generic form exists; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grass-fed card with badge and eligibility | no | no | no | Applications flatten to kind `application` (`records.ts:64-76`) and are filtered out of the Certification desk (`certification-desk.tsx:14-16,126-128`); the eligibility gate `range housing / forage acreage` is engine-only (`certifications.ts:414-429`) |
| Pasture summary: paddocks, grazing days, rotation notes | partial | partial | no | The only catalog grazing verb is "Manage pasture" (`action-catalog.ts:199-203`); rotate/graze/check/establish live in More Tools only (`housing.ts:1132-1160,1298`) |
| Grazing log rows with herd, days and evidence | partial | partial | no | Logging exists through `log_certification_record` (`certification.ts:256-389`), but the UI shows only `recordCount`; a grazing move writes paddock state and `lastGrazeDay`, not a husbandry procedure (`housing.ts:700-780`) |
| Paddock map with grazing shading | no | no | no | `FarmBoard` draws fields, herds and buildings only (`farm-board.tsx:1-90`); no pasture layer or legend |
| Rotation safety: rest, residual, parasites, water | no | partial | no | `checkRotation` explains fence, frozen water and 21-day rest (`grazing.ts:449-489`), but no panel exposes `restDays`, `residualCm` or `parasiteLoad` |
| Apply with fee, records and activation note | partial | partial | partial | Generic `ProgramApplicationWizard` (`program-application-wizard.tsx:56-90`); `grass_fed` is 0-transition, 10%, 1,200¢/acre, 1 record (`certifications.json:76-88`) and none of it is shown |
| Premium line at livestock sale | no | no | no | Certification premium compares the product id to grain `crop_ids` (`certifications.ts:195-203,978-1015`); the livestock sale applies only the welfare multiplier (`registry-livestock-sales.ts:1085`) |
| Outlet rule and reason when premium absent | no | no | no | Channel buttons carry labels only (`grain-sale-wizard.tsx:129-147`); no `requires_certification` badge anywhere |
| Audit panel and suspension | partial | partial | no | Expiry/reinstatement deadlines (`observe-alerts.ts:680-700`); `AuditSection` is field-driven (`programs-desk.tsx:266-380`) |
| Duplicate application guard | no | partial | no | Engine returns `ALREADY_ENROLLED` with an application id (`certification.ts:123-135`); the UI neither disables Apply nor links to the record |
| AI evidence beside each call | no | no | partial | Timeline is filtered log text (`AIScreen.tsx:170-208`); trace shows tool names only (`decision-trace-panel.tsx:98-130`) |

## Gaps

- The grazing toolkit is split: `manage_pasture` is the only chore-level verb, while `rotate_pasture`, `graze_paddock`, `check_rotation` and `establish_paddock` are reachable only through More Tools (`action-catalog.ts:199-203`, `housing.ts:1132-1160,1298`).
- The herd page's housing section shows headroom only (`herd-plan.ts:218-232`); rest days, residual height, forage ceiling and parasite load - the numbers that make a rotation legible - are never shown.
- No grazing log and no season summary, so the prompt's central record-keeping habit has no surface.
- A grazing move is not certifiable evidence: `certificationEvidenceCorroborated` accepts dated herd procedures or field work (`certifications.ts:473-521`), while grazing writes `paddockId` and `lastGrazeDay` (`housing.ts:700-780`).
- The eligibility gate is invisible: a player cannot see whether a grazing herd, forage acreage or forage stand qualifies them (`certifications.json:76-88`, `certifications.ts:414-429`).
- The 10% badge premium cannot occur on a livestock sale because the certification covers corn, oats, barley, sorghum, alfalfa and cover mix (`certifications.json:76-88`).
- No activation or carryover sentence, no sale-preview line, no suspension banner, no duplicate guard.
- No pasture map shading or text alternative; no link from a paddock row to its map position.

## Proposed UX

- **Pasture board** in the herd/pasture view: one row per paddock with acres, forage `kg/ha`, residual `cm`, rest days against the 21-day requirement, parasite load, water share, and the herd currently grazing it; sorted "ready to graze" first and filterable by herd.
- **Rotation move dialog**: pick herd, paddock and days; live `checkRotation` sentences ("fence is down", "water is frozen solid", "needs 6 more rest days"); project residual after the take and warn "this would overgraze below 8 cm" before confirming.
- **Grazing log**: season rows by paddock and date with herd, days, residual, and evidence chip; a missing chip offers "File grazing record" with the paddock and date range prefilled; a season summary tallies grazing days per paddock.
- **Pasture map**: paddock shading by grazing days, a legend, and the same data as a text list; selecting a paddock filters the log.
- **Grass-fed card**: badge, eligibility line ("grazing herd: yes · forage acreage: 12 ac"), `10% premium · 1,200¢/acre · 1 record · 20% audit risk`, activation sentence, status chip and the primary next action.
- **Application dialog**: herd, pasture acres, fee total, record obligation, audit risk and the honest activation note before confirmation.
- **Sale preview**: base price, `Grass-fed +10%` only when applied, the separate range/egg premium when it is the one paying (`grazing.ts:122`), and a muted reason row when the badge line is absent.
- **Guided reminder**: when a grazing move is made without a matching record, a card offers to file it with the paddock and day already filled.
- **Audit panel and suspension banner**: chance, yearly window, last result, reinstatement day, recovery list.
- **AI cockpit**: one line per grazing check with paddock, rest days and residual, one per record call with its evidence, and one per sale with the premium actually applied.

## Data and server needs

- `TurnContext.pastures[]`: paddock id, acres, forageKgHa, residualCm, restDays, parasiteLoad, waterShare, currentHerdId, lastGrazeDay.
- `TurnContext.grazingLog[]`: paddockId, herdId, day, days, residualCm, evidence, applicationId, complete.
- `TurnContext.certificationPrograms[]` and `certificationApplications[]` as in the certification hub projection, including `reachableThisRun` and `premiumPct`.
- Sale preview fields for `certificationPremiumPct`, `welfareMultiplier`, `rangePremiumPct` and a withheld reason, read from the engine rather than recomputed.
- Per-channel `requiresCertification`, `gateSatisfied` and `remainingCapacity`, already computed in `quotes.ts:280-360`.
- Do not expose the audit seed or RNG state; publish chance, window and past results only.

## Accessibility

- Paddock selection is a searchable list as well as a map; the map has a text alternative listing the same shading values.
- Grazing rows are a real table with column headers and tabular dates.
- Units are always present: `ac`, `cm`, `kg/ha`, `%`, `¢/acre`.
- Rest-day status is text ("6 of 21 days rested"), not colour alone.
- Audit and grazing deadlines appear in the event rail and remain reviewable.
- Reduced motion disables map and row transitions (`juice.ts:12-22`, `global.css:216-230`).

## Player mental model and learnability

- **Prerequisites:** the student knows cattle graze pasture and that a premium is a higher price at some buyers.
- **Likely misconception:** grass-fed is a label you buy. It is a claim about how the animals were raised, so the card must be gated on grazing and pasture state and fed by grazing records.
- **First success:** log one grazing record with paddock, herd, dates and evidence, and see audit readiness update.
- **Teaching order:** pasture state and eligibility → application and fee → grazing records across the season → the audit → the premium at sale.
- **Safe practice:** it appears with the first grazing herd, `checkRotation` is read-only before a move, and the first season focuses on building the log rather than chasing the premium.

## Usability risks

- **Missing a grazing record** - prevention: a season summary of grazing days and a complete/missing chip per row; recovery: the blocked sale names the paddock and date range needed.
- **Assuming an in-year payoff** - prevention: the application dialog gives the activation date; recovery: the premium line appears only when it applies.
- **Confusing base price with premium** - prevention: the sale preview separates the lines; recovery: the outlet rule note explains any absence.
- **Trust risk: overgrazing to chase a record** - prevention: the move dialog previews the residual and warns below 8 cm; recovery: the paddock board shows the degraded ceiling and rest recovery.

## Emotional experience and pacing

- **Before:** ownership of a pasture and a herd.
- **During:** the season-long habit of logging rotations.
- **After:** a claim earned by evidence, not asserted.
- **Peak and ending:** the audit-ready moment is the peak; the first eligible sale with a separate premium line is the ending. Remove tedium - logging should connect to the paddock map the player already uses.

## Juice and feedback moments

- **Grazing record logged** (level 1): the paddock shading on the map extends by the days grazed; reduced motion: log row only; sound: none.
- **Season summary** (level 2): grazing days tally per paddock into a season total; reduced motion: data table; sound: none.
- **Premium sale** (level 2): the premium line appears under the base price; reduced motion: final figures; sound: none.

## Open questions

- Is a paddock map enough motivation to keep a grazing log all season?
- Do students understand the difference between grass-fed and welfare certification?
- Should the log be partially auto-filled from the player's own pasture moves?

## Acceptance criteria

- [ ] A student understands that grass-fed is about pasture and grazing evidence, not just a label.
- [ ] Grazing records can be logged with evidence and are visible in a season summary.
- [ ] The premium appears only on eligible outlets with complete records.
- [ ] Activation timing is honest when the transition cannot finish this season.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] The sale preview separates base price from the premium line.
- [ ] Duplicate applications never charge twice.
- [ ] A student can complete the core task without reading JSON or a tool name.

## Core dependencies (out of scope)

- Mapping grass-fed certification to livestock products and outlets is core/catalog work; `crop_ids` are grain and forage ids (`certifications.json:76-88`).
- Transition-year accounting, grazing eligibility and premium settlement are core-owned; the UI displays them honestly (`certifications.ts:978-1142`).
- Whether a grazing move can itself corroborate a certification record is a core record rule (`certifications.ts:473-521`); pasture and grazing state come from the engine's land and livestock systems.
