# Partial plan of attack - People & contractors

> Scope: the 49 partially-supported reports grouped because they share the People desk crew surfaces, the Contractor desk booking and quote surfaces, the Info desk consult and source surfaces, and the community counterparty surfaces. Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open in this area**: No area report is below Partially supported. Payroll detail, contractor capacity by pool and the remaining delegation `[L]` items are still open.
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

Every report in this group is the same loop with a different person at the end: the farm needs labour, the player reserves or assigns it, the worker or crew does the job, and the ledger, standing and qualifications settle afterwards. Contractors are labour you rent and workers are labour you own, so they meet at one crew projection, one booking row and one counterparty standing model. The same few dropped fields - crew readiness, community detail, contractor booking state - block most of the group, which makes this one effort, not forty-nine.

## Reports covered (49)

- contractor crew services (9): `plan-prompt/contractors-01-custom-combine-harvest.md`, `plan-prompt/contractors-02-custom-spraying.md`, `plan-prompt/contractors-03-custom-hauling.md`, `plan-prompt/contractors-04-tile-drainage-installer.md`, `plan-prompt/contractors-05-custom-baling.md`, `plan-prompt/contractors-06-custom-trucking.md`, `plan-prompt/contractors-07-custom-tillage.md`, `plan-prompt/contractors-08-custom-planting.md`, `plan-prompt/contractors-09-custom-drilling.md`
- professional consults (6): `plan-prompt/contractors-10-veterinarian.md`, `plan-prompt/contractors-11-crop-consultant-agronomist.md`, `plan-prompt/contractors-12-nutritionist.md`, `plan-prompt/contractors-13-accountant.md`, `plan-prompt/contractors-14-lawyer.md`, `plan-prompt/contractors-15-union-representative.md`
- agents & inspectors (6): `plan-prompt/contractors-16-beekeeper-pollination-contract.md`, `plan-prompt/contractors-17-farm-lender.md`, `plan-prompt/contractors-18-insurance-adjuster.md`, `plan-prompt/contractors-19-certification-auditor.md`, `plan-prompt/contractors-20-field-verification-inspector.md`, `plan-prompt/contractors-21-food-safety-residue-lab.md`
- market & information professionals (5): `plan-prompt/contractors-22-equipment-dealer.md`, `plan-prompt/contractors-23-market-analyst.md`, `plan-prompt/contractors-24-paid-weather-service.md`, `plan-prompt/contractors-25-neighbour-coffee.md`, `plan-prompt/contractors-26-extension-bulletin.md`
- crew roles (9): `plan-prompt/workers-01-farm-owner.md`, `plan-prompt/workers-02-foreman.md`, `plan-prompt/workers-03-equipment-operator.md`, `plan-prompt/workers-04-field-worker.md`, `plan-prompt/workers-05-livestock-worker.md`, `plan-prompt/workers-06-logistics-driver.md`, `plan-prompt/workers-07-milker.md`, `plan-prompt/workers-08-stockperson.md`, `plan-prompt/workers-09-spray-hand.md`
- machine specialist (1): `plan-prompt/workers-10-machine-operator-specialty.md`
- community counterparties (13): `plan-prompt/workers-11-neighbour-farmer.md`, `plan-prompt/workers-12-landlord.md`, `plan-prompt/workers-13-cooperative-representative.md`, `plan-prompt/workers-14-elevator-buyer.md`, `plan-prompt/workers-15-food-bank.md`, `plan-prompt/workers-16-neighbour-orchard.md`, `plan-prompt/workers-17-neighbour-creek.md`, `plan-prompt/workers-18-neighbour-town.md`, `plan-prompt/workers-19-landlord-hansen.md`, `plan-prompt/workers-20-processor.md`, `plan-prompt/workers-21-regulator.md`, `plan-prompt/workers-22-input-supplier.md`, `plan-prompt/workers-23-flower-cutting-crew.md`

## Shared gaps

- **Crew readiness is published then dropped.** Specialty, qualified operations, hours today, span, fatigue and machine service due exist on `crewReadiness` (`observe-views.ts:4054-4122`) but the workers projection keeps only `trainingProgress` (`observation.ts:1049-1078`); the owner is not in the crew projection at all. Hits workers-01, 02, 03, 04, 07, 08, 23.
- **Counterparties lose their identity.** `records.ts:64-92` singularizes every neighbour to `kind: 'neighbour'`, and `protocol.ts:931-947` projects only `reputation`, `regulatorStanding` and `coop` from the community slice, so the food bank, town, co-op, orchard, creek, processor and supplier all render as one generic row. Hits workers-11, 15, 16, 18, 19, 20, 21, 22.
- **Standing is a number without a meaning.** Three band vocabularies disagree (`counterparty-plan.ts:337-343`, `neighbours-desk.tsx:31`, `community.ts:132-139`), a 0-100 score renders as `50%` through `MetricGauge`, and no history carries a signed cause. Hits workers-12, 13, 14, 16, 19, 20, 21, 22.
- **Contractor bookings are half-published.** `standStage`, `enablingTool`, `nextEnablingTool` and `recordedOnly` are computed (`observe-views.ts:4755-4809`) and stripped (`observation.ts:517-534`); the quote view omits base rate, pool and booked share, and the wizard can only book four of the nine services. Hits contractors-01, 03, 04, 05, 06, 08, 09.
- **Consults are generic scalars.** A pending consult, a resolved reply and an expired one look identical in the Info desk (`info-desk.tsx:354`), with no fee lock, reply-day countdown, conflict ribbon or advice-versus-procedure tag. Hits contractors-10 to 15, 23, 25, 26.
- **Gates are discovered by refusal.** Label, PHI/REI, CDL, axle, certification, calibration, residue and water setback are enforced in the engine but invisible until submit (`field-work.ts:369-465`, `registry-work-order-activation.ts:404-409`). Hits contractors-02, workers-06, 09, 14, 17, 21, 22.
- **Refusals are codes, not sentences.** `language.ts:3-38` has no copy for `CROP_NOT_MATURE`, `SECOND_OPINION_REQUIRED`, `COPPER_RISK`, `WATER_SETBACK_VIOLATION`, `LABEL_VIOLATION`, `DRIFT_RISK_EXCEEDED`, `INVALID_COUNTERPARTY`, `UNKNOWN_LEASE`, `ADVICE_EXPIRED` or `BELOW_ACTION_THRESHOLD`.
- **No receipt closes the loop.** The journal discards result details (`GameScreen.tsx:484-496`), so settlement, standing deltas, donations and cuts leave no durable line. Hits contractors-01, 03, workers-15, 18, 20, 23.
- **Labour cost is a rate, not a ledger.** Payroll boards show `¢/hr` only, with no accrued pay, overtime split or owner `0¢` row (`people-desk.tsx:371-434`, `crew-plan.ts:577-605`); a hire, a contractor fee and a consult fee never reconcile against the same day's cash. Hits workers-01, 02, 23, contractors-15.
- **Machine and operator live in different rooms.** The Equipment desk inspects a machine and the People desk assigns a hand, but no surface binds machine, implement and operator with compatibility, hours and fuel in one check (`equipment-desk.tsx:761-977`, `action-catalog.ts:1136-1149`). Hits workers-10, 03.

## Shared foundations (build once)

- **Crew readiness projection and one Worker card** in the People desk: `desks.crew[].readiness` plus an owner pseudo-worker with `role: 'owner'`, `wageCentsPerHour: 0` and the same card fields for everyone (`observation.ts:1049-1078`, `observe.ts:3942-3952`).
- **Community counterparty projection and one standing panel:** full `externalities.community`/`neighbours` detail, a kind-preserving record mapper, one band vocabulary, a `/100` score and a signed cause history (`community.ts:489-560`, `counterparty-plan.ts:215-236`).
- **Contractor service shelf and booking row:** every service in one quote strip with base rate, pool, booked share, peak week, maturity, recorded-only flag, penalty and enabling tool (`contractor-capacity.ts:311-344`, `observe-views.ts:4755-4809`).
- **Consult reply card** in the Info desk, shared by every specialist and advice source: face, fee, reply day, conflict ribbon, confidence, advice-versus-procedure tag and an "Act on this" link.
- **Plain-language layer:** `language.ts` copy plus a next-action button in the outcome banner for every code this group can raise, with glossary entries for span, overtime, CDL, axle, PHI, REI, lien, covenant and clawback.

## Plan of attack

**Phase 1 - Shared projections and shells (P0)**

- `[M]` Crew readiness in the People desk: project `crewReadiness` into `desks.crew[].readiness` (role, specialty, qualified operations, hours today, shift cap, fatigue, span used/limit, machine service due, no-show odds) and render one Worker card with a role chip, hours ring, fatigue band and qualification badge. - serves: 10 reports (workers-01 to 09, 23)
  - Done when: every crew row names its specialty and hours, and an unqualified assignment is blocked on the card with the missing certificate, not after submit.
- `[M]` Community counterparty projection plus one standing panel: preserve each neighbour's kind, project name, distance, bearing, sensitive crop, band, priced standing, donations, complaints and intake, then render a single band vocabulary with a `/100` score, a "what the band changes" sentence and signed cause history. - serves: workers-11, 12, 13, 14, 16, 18, 19, 20, 21, 22
- `[M]` Contractor service shelf and booking projection: publish `standStage`, `enablingTool`, `nextEnablingTool`, `recordedOnly`, base rate, pool, booked share and peak week; one shelf row per service (combine, spray, haul, tile, bale, truck, till, plant, drill) with a quote strip and a working Book button. - serves: contractors-01 to 09
  - Done when: every service row books, and a recorded-only service says "records the hire - move the grain yourself" before the player pays.
- `[M]` Consult reply card in the Info desk: specialist face, fee lock, reply-day countdown, conflict ribbon ("sells inputs"), confidence band, advice-versus-procedure tag, second-opinion link and an "Act on this" enabling tool. - serves: contractors-10, 11, 12, 13, 14, 15, 23, 25, 26
- `[S]` Plain-language refusal layer: `language.ts` entries and a next-action button for the group's codes (`CROP_NOT_MATURE`, `SECOND_OPINION_REQUIRED`, `COPPER_RISK`, `WATER_SETBACK_VIOLATION`, `LABEL_VIOLATION`, `DRIFT_RISK_EXCEEDED`, `INVALID_COUNTERPARTY`, `INTAKE_CAPACITY_EXCEEDED`, `UNKNOWN_LEASE`, `ADVICE_EXPIRED`, `BELOW_ACTION_THRESHOLD`). - serves: every refusal path (contractors-01, 02, 04, 10 to 15, workers-06, 12, 15 to 19, 21)

**Phase 2 - Player surfaces (P1)**

- `[L]` Owner and delegation on the People desk: owner card pinned first with a `7 / 12 h` day ring (10 h tick), fatigue band, `Span 4 / 10`, payroll row `0¢ - owner's own labour is unpaid`, certification note, four-lane delegation board (Queued / Assigned / In review / Done) with approve/reject, availability list and an honest owner-only empty state. - serves: workers-01, 02, 04, 05
- `[M]` Assignment and qualification flow: replace free-text chore and worker pickers with a checklist (certificate, CDL, specialty, calibration, machine compatibility), a `Fatigue 42 → 57` and overtime line before confirm, a `Rest` action beside an exhausted hand, and a machine/implement/operator bind step. - serves: workers-03, 06, 07, 08, 09, 10, 23
- `[M]` Contractor settlement loop: maturity chip in the field picker, My Bookings table (status, week, field, crew-days, locked cost, standing effect), a settlement card reconciling cost with grain delivered (Guided Farm 3 at the harvest milestone, Manual 1), a standing card explaining the 0.8-1.2x multiplier, and a real cancellation dialog with the 25% penalty. - serves: contractors-01, 02, 03, 05, 07
- `[M]` Livestock professionals: vet clinic with an "advice is not a cure" split and a procedure sheet; agronomist reply with conflict ribbon and a label/PHI/REI card; nutritionist ration before/after with the copper gauge. - serves: contractors-10, 11, 12
- `[M]` Finance professionals: accountant tax desk (§179 / bonus / MACRS cards, five-day tracker, projection document, lender-package row); lawyer contract inbox with a per-contract verdict and lien banner; union rep representation panel with a wage-band comparator. - serves: contractors-13, 14, 15
- `[M]` Agent panels: pollination contract panel (bloom timeline, hive stepper, accept preview, settlement card, spray bee-hazard gate); lender panel from `desks.lender` (six documents, covenant table, day 30/275/306 ribbon, guarantee quote, release-lien action); insurance office (policy cards, 72-hour disaster banner, claim tracker, prevented-planting picker, appeal composer, settlement card). - serves: contractors-16, 17, 18
- `[M]` Assurance panels: certification program comparison with transition timeline, audit notice/result card and suspension banner; work-order verify entry with the eight check kinds, result card, rework tracker and $50 clean-audit credit; residue lab panel with a shared sale-gate badge across outlets, traceability chain and apiary block; regulator compliance center with violations, fines, exact fix, standing history and rider premium. - serves: contractors-19, 20, 21, workers-21

**Phase 3 - Long tail (P2)**

- `[M]` Neighbour action cards: drift buffer ring and wind arrow on the map, complaint-response card prefilled with the complaint id, and a donation dialog with a lot picker, distance check, intake meter and a non-cash receipt. - serves: workers-15, 16, 17, 18
- `[M]` Business counterparty desks: lease offer comparison and negotiation room with a rent ledger (workers-12, 19); co-op membership card with capital call, delivery tracker and patronage statement (workers-13); processor contract card with payout, pickup day and a finished-goods shelf with expiry (workers-20); elevator slot calendar and booking (workers-14); supplier quote, delivery chip and cancel preview (workers-22).
- `[M]` Info sources and dealer: equipment dealer quote builder with new-versus-used, financing and delivery window (contractors-22); analyst report reader with freshness chip and advice-versus-outcome journal (contractors-23); paid-weather subscribe preview and forecast-accuracy journal (contractors-24); neighbour coffee card (contractors-25); extension bulletin with the three-day lag timeline (contractors-26).
- `[M]` Flower cut workflow: bloom-readiness row on the flower field, a cut chore with per-cut hours, PPE/heat gate and pass card, a cooler card, and an owner-versus-hired cost comparison. - serves: workers-23

## Core dependencies

- Crew and owner slices in `protocol.ts` desks (owner as a pseudo-worker, span, hours bands); no engine rule changes, only projection.
- Community detail is engine-owned (`community.ts`); the client needs the full slice plus a kind-preserving record mapper. Negotiation session views for leases do not exist in `protocol.ts` yet.
- Contractor quotes and settlement are core-owned (`contractor-capacity.ts`, `coop-system.ts`); the UI needs a settlement delta (grain value, cost, standing change) and typed refusal data (`nextAvailableWeek`, service, weekIndex, enablingTool).
- Postharvest `gradedLots` is typed `unknown` (`protocol.ts:950`); elevator `operatingHoursPerDay`/`deliverySlots` are dropped; insurance claim fields and the lender package view have no consumers.
- The water-setback policy near creeks is an engine decision ("free will with fines" today); until it lands the UI shows the breach honestly with the fine, never a fake pass.
- Until each lands, the surface says "not published" with the reason and never reconstructs or estimates the value client-side.

## Quick wins

- `[S]` Standing unit fix: drop the `%` and pick one band vocabulary - visibly improves workers-16, 19, 21 and 22.
- `[S]` Kind passthrough in `records.ts` so the food bank, town and co-op get their own icon, text and quick action - workers-11, 15, 18.
- `[S]` Contractor quote strip with the peak marker and booked-share chip from data already in the engine - contractors-01, 09.
- `[S]` `language.ts` copy for the ten most common refusal codes plus glossary entries - every member that can be refused.

## Exit criteria

- Re-run the group's 49 prompts; each verdict must stay the same or improve, then regenerate the ledger: `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py`.
- No worker surface needs a raw tool form for a basic assignment, and every crew card shows specialty, hours and qualifications from the projection.
- Every counterparty row carries a named kind, one band vocabulary and a cause on each standing change.
- Every contractor service is bookable from one shelf and settles with a receipt that reconciles cost against delivered value.
- No refusal in this group shows an untranslated code without a named next action.
