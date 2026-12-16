# Cold-start machinery farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/45-cold-start-machinery-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Equipment desk now has a read-only Cold watch card that renders each machine's published cold-start risk as a Cold/Watch/Warm word with a gauge, freezing/laid-up/winter-diesel badges and the existing Refuel and Lay up actions; what remains is the mitigation deal (a winter-blend choice with cost and estimated risk reduction), the risk reason, the morning start receipt, the wear explanation and the season repair budget.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/45-cold-start-machinery-farmer.e2e.ts` · 3 expected · 10 unexpected · 0 flaky · 36 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The cold watch shows the freezing season state and the night low with a band and an… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-bd61b-band-and-an-estimate-label-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-bd61b-band-and-an-estimate-label-/error-context.md) |
| Each machine shows fuel type, condition and a cold-start risk with its reason | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-bd524-start-risk-with-its-reason-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-bd524-start-risk-with-its-reason-/error-context.md) |
| A mitigation shows its cost and an estimated risk reduction before confirmation, and… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-e642e-e-morning-result-is-honest-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-e642e-e-morning-result-is-honest-/error-context.md) |
| A cold-season breakdown posts a receipt with its cause and the delayed work order | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-91cd4-and-the-delayed-work-order-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-91cd4-and-the-delayed-work-order-/error-context.md) |
| A machine without usable data shows an honest unavailable risk, never a fabricated low… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-0d4d8-ever-a-fabricated-low-risk-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-0d4d8-ever-a-fabricated-low-risk-/error-context.md) |
| No raw tool name, JSON or machine id appears on a player surface; the mitigation dialog… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-e03ca-g-result-ends-in-a-receipt-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-e03ca-g-result-ends-in-a-receipt-/error-context.md) |
| Litres are bounded with a unit chip and a sensible default, temperatures carry °C and a… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-5cd33-estimate-never-a-certainty-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-5cd33-estimate-never-a-certainty-/error-context.md) |
| Machine options are grouped with disabled reasons, and no default is a machine already… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-5a652-a-machine-already-in-a-job-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-5a652-a-machine-already-in-a-job-/error-context.md) |
| The cold watch and mitigation dialog have no horizontal overflow at 360 px and pass axe… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-ed7eb-erious-critical-violations-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-ed7eb-erious-critical-violations-/error-context.md) |
| A test names the behaviour: refuelling lowers the estimated risk, a failed start posts… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-65a8b-on-cannot-be-charged-twice-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-45-c-65a8b-on-cannot-be-charged-twice-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The cold watch shows the freezing season state and the night low with a band and an…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements:.
- **New truth** - `Each machine shows fuel type, condition and a cold-start risk with its reason` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements:.
- **New truth** - `A mitigation shows its cost and an estimated risk reduction before confirmation, and…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements:.
- **New truth** - `A cold-season breakdown posts a receipt with its cause and the delayed work order` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements:.
- **New truth** - `A machine without usable data shows an honest unavailable risk, never a fabricated low…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements:.
- **New truth** - `No raw tool name, JSON or machine id appears on a player surface; the mitigation dialog…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements:.
- **New truth** - `Litres are bounded with a unit chip and a sensible default, temperatures carry °C and a…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements:.
- **New truth** - `Machine options are grouped with disabled reasons, and no default is a machine already…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements:.
- **New truth** - `The cold watch and mitigation dialog have no horizontal overflow at 360 px and pass axe…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.
- **New truth** - `A test names the behaviour: refuelling lowers the estimated risk, a failed start posts…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Cold watch') resolved to 2 elements:.

<!-- test-run-evidence:end -->

## What the prompt asks for

- One Equipment desk view of the fleet and the cold: each machine's condition, fuel, job, and whether the freezing season is active.
- A per-machine cold-start risk read derived from the fuel in it, the temperature and its condition, with the reason spelled out ("summer diesel at -8 °C").
- Prevention verbs - warm, refuel with winter blend, park under cover, defer the job - each with a cost and an expected effect labelled as an estimate.
- Honest consequences: a failed start is a real breakdown with a repair cost and a delayed work order, and cold-season wear is visibly heavier.
- A season budget of repair spend and avoided failures, so the trade-off is felt rather than just paid.
- A cold watch strip with tonight's low as a band, a freezing-season badge, and the at-risk machines by name.
- A machine care card with condition, fuel type and level, risk as Low/Moderate/High with its reason, and mitigation buttons with costs.
- A mitigation dialog showing the deal before Confirm: cost, risk before/after as an estimate, and what it does not fix (flat battery, worn starter).
- A morning receipt stage on the card - started, struggled or down, the condition delta and the delayed order, with jump and repair verbs - not a vanishing toast.
- A breakdown receipt that names the cause, plus a season panel of repair spend, breakdowns, avoided starts and deferred jobs.
- An honest unavailable risk for a machine with no usable data (never a fabricated Low), and an empty state that still shows the low.
- Warnings (hard-freeze band, summer diesel, worn machine, critical job on a cold night) and the never-hide list: uncertainty, heavier wear, breakdown cost, forecast band.
- Progression: one machine and refuel first, then warming and parking, then the fleet view and deferral, then winter planning; the wear multiplier withheld until the first cold-season service.
- Failure copy for a flat battery, no free bay, a deferred job with a closing window, and a machine with no fuel tank; every refusal kept in the journal with its reason and enabling action.
- Workers and automation: who is assigned, whether their shift is on a cold night, and automation that warms or refuels with a receipt and an off switch.
- Accessibility: keyboard path, °C with tabular figures and a text band, icon + word risk, numeric condition readout, reduced motion, plain copy for "winter blend"/"cold crank"/"wear multiplier", a keyboard-complete dialog with Escape and focus return, 360 px with 44 px chips and an axe-clean pass.
- The five lens sections filled specifically, with six named usability risks, the emotional arc and three juice moments at levels 1-2.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fleet and cold on one desk | partial | partial | partial | The Cold watch lists at-risk machines only, without condition, fuel litres or job (`equipment-desk.tsx:1126-1272`); the fleet list keeps condition gauges (`equipment-desk.tsx:246-286`); `get_machinery_status` carries the cold fields (`machinery.ts:737-768`) |
| Freezing season state | yes | partial | partial | `Freezing`/`Not freezing` badge (`equipment-desk.tsx:1132-1136`) and per-machine freezing badge (`equipment-desk.tsx:1188-1190`) from the `freezing` projection (`observe-views.ts:2824-2826`); the tool publishes it too (`machinery.ts:758-760`) |
| Per-machine cold-start risk | yes | partial | partial | Band word, percent and gauge (`equipment-desk.tsx:1174-1187,1244-1254`) over `coldStartRiskPct` (`observe-views.ts:2822`; `protocol.ts:2149`); the machinery tool recomputes it (`machinery.ts:761-768`) |
| Risk reason | no | no | no | The card explains only the 25% threshold (`equipment-desk.tsx:1255-1261`); the cause comes from winter grade and freezing (`machinery-system.ts:379-385`) and is never spelled out |
| Fuel type and level | partial | partial | partial | `Winter diesel` badge or `Winter diesel not published` (`equipment-desk.tsx:1194-1200`) fed by records (`equipment-desk.tsx:375-379`; `observation.ts:3759`); tank litres in the depot list (`equipment-desk.tsx:985-1016`); no summer/mixed grade |
| Mitigation with cost and estimated effect | partial | partial | no | Refuel and Lay up per machine (`equipment-desk.tsx:1202-1241`); lay-up has a dry-run cost preview (`machinery-logistics.ts:1676-1685`); the refuel form has no grade field (`action-fields.ts:1042-1053`) and its summary shows no risk step (`action-summary.ts:375-412`) |
| Morning result and receipt | no | partial | no | Generic dialog receipt (`action-dialog.tsx:444-455,883`) and outcome banner only; no cold-start result, condition delta or delayed order |
| Breakdown receipt with cause | partial | partial | partial | Repair and resume quote on the desk (`equipment-desk.tsx:1758-1766`); `MACHINE_BREAKDOWN` maps to repair (`observe-alerts.ts:4432`) without naming cold or fuel as the cause |
| Season repair budget | no | no | no | `buildSeasonRecap` has summary, money, score, decisions, weather, inputs, spatial and next - no machinery section (`season-recap.ts:761-773`) |
| Forecast low with band | partial | partial | partial | `Tonight's low N °C` is a single point from the winterisation projection (`equipment-desk.tsx:1141-1145`; `observe-views.ts:2970`) with no band or estimate tag; the weather strip already renders a p10-p90 band with an `est.` tag (`weather-strip.tsx:50-57`) |
| Empty state | yes | n/a | n/a | `No machines at risk tonight. The cold watch still shows the low...` (`equipment-desk.tsx:1147-1151`) |
| Honest unavailable risk | partial | partial | no | `Winter diesel not published` and `Wear explanation/Breakdown receipt: not published` rows (`equipment-desk.tsx:1197-1199,1262-1265`); but the bridge defaults a missing risk to 0 (`observation.ts:2225,325-327`) and the card filters 0-risk machines out (`equipment-desk.tsx:389-391`), so "no data" and "no risk" look the same |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists; n/a = the mode has no such surface.

## Gaps

- The Warm band can never render. `coldWatchBand` maps 0/NaN to `warm` (`equipment-desk.tsx:124-127`; `cold-watch.test.ts:6,11`) but the list drops every machine with `riskPct <= 0` (`equipment-desk.tsx:389-391`), so only Cold and Watch appear and a warmed machine silently disappears instead of reading Warm.
- No forecast band on the cold watch. The low is the winterisation point (`equipment-desk.tsx:1141-1145`; `observe-views.ts:2970`) even though the weather view publishes p10/p90 with an `est.` tag (`weather-strip.tsx:50-57`; `protocol.ts:3210-3230`), and the winterisation projection is explicitly advisory (`observe-views.ts:2951-2954`).
- No reason line. Fuel grade, freezing and wear are the engine's inputs (`machinery-system.ts:379-385`) but the card only restates the threshold (`equipment-desk.tsx:1255-1261`); the winter-diesel badge is the closest fact and it conflates "summer grade" with "unknown" because the field is published only when true (`observation.ts:3759`).
- Refuelling cannot be asked for winter blend. The action form exposes machine, litres and source only (`action-fields.ts:1042-1053`), while the tool accepts an optional grade (`machinery-logistics.ts:855`) and still stamps winter only from the drawn lots (`machinery-logistics.ts:1084-1091,1109-1116`), so the player has no way to see or choose what they are buying.
- No warm, park or defer verb in the cold watch; `pause_work_order` and `reorder_work_order` exist (`scheduler.ts:454,548`) but are not offered next to the risk. Lay up is offered (`equipment-desk.tsx:1222-1241`) and refuses without a free covered shed (`machinery-logistics.ts:1614-1643`), but the refusal reason is not shown on the card.
- No morning receipt. The card itself says `Breakdown receipt: not published.` (`equipment-desk.tsx:1264`); the only after-the-fact surfaces are the generic receipt stage (`action-dialog.tsx:883`) and the `MACHINE_BREAKDOWN` alert (`observe-alerts.ts:4432`).
- No wear explanation. `appliedWearMultiplier` is stamped on the machine (`machinery-system.ts:506,531`; `machinery.ts:67`) but is not projected anywhere (`observe-views.ts`, `protocol.ts` carry no such field), while the factor is `(freezing ? 4 : 0.5) * (1 + fuelQualityUpliftPct)` (`machinery-system.ts:454-456`; `machinery.ts:206`) - 8x before fuel uplift.
- Two risk numbers disagree. The desk shows the persisted stamp (`observe-views.ts:2822`) which is cleared when the season ends (`machinery-system.ts:2624-2646`) and zeroed by winter fuel (`machinery-logistics.ts:997,1113`), while `get_machinery_status` recomputes from current grade and freezing (`machinery.ts:761-768`).
- Two freezing thresholds. The desk badge is `tMinC < 0` (`observe-views.ts:2824-2826`) while the engine's cold logic is `< 2 °C` (`machinery.ts:1598-1603`), so the badge can read "Not freezing" while cold-soak and cold wear still apply.
- The gelling warning never reaches the desk. `FUEL_GELLING_RISK` is posted with a prose message (`machinery-system.ts:2329-2338`) but only surfaces in the notices feed (`journal-panel.tsx:651-730`).
- A ready-made receipt is buried. The `MACHINE_COLD_EXPOSURE_COMPARATOR` notice already states exposed vs laid-up loss and avoided % (`observe-views.ts:5167-5199`, message at `observe-views.ts:5191`) with `lay_up_machine` as its enabling tool (`machinery.ts:1741-1782`), but it sits among notices and is not tied to the machine row.
- No glossary entry for winter blend, cold crank or wear multiplier: `glossary.ts` has 130 entries (first at `glossary.ts:21`) and none of these terms.
- The machine list on the cold watch is capped server-side by `MAX_DESK_ARRAY` with no dropped count, the same pattern as the asset watch slice (`observation.ts:2186-2187`).

## Proposed UX

- Keep one Cold watch card and extend it rather than adding panels. Header: `Freezing` badge, `Tonight -6 °C (-9 to -3) · est.` from the weather forecast band, and `2 machines at risk`.
- Show every machine in the card, Warm included, sorted Cold -> Watch -> Warm, with `Cold risk 25% - at the alert threshold` as icon + word + number, a `Summer diesel` / `Winter diesel` / `Grade unknown` chip, and the reason in plain words: `summer diesel at -6 °C` or `worn machine, 34% condition`.
- Reuse the existing gauge but tag it `estimate` when it comes from the forecast rather than a settled stamp; `MetricGauge` already accepts an `estimate` flag (`game-ui.tsx:144,156`).
- Mitigation row per machine: `Refuel winter blend`, `Warm up`, `Park under cover`, `Defer job`, plus the existing `Lay up`; each shows its cost (`$64`, `0.4 h`, `bay 2 free`, `+2 days`) and the words `lowers the chance`, never `prevents`.
- The refuel dialog gains a grade select (winter/summer) defaulted to winter when freezing, litres bounded by the tank with the shortfall default (`action-catalog.ts:2857-2878`), the yard price, and a preview line `Risk 25% -> 0% (estimate) · does not fix a flat battery`. Confirm disables while the order is pending.
- Morning receipt as a stage on the same card: `Started` or `Did not start - battery flat at -6 °C`, `condition -1.2%`, `Order #212 delayed 2 days`, and the verbs `Jump start` / `Repair`.
- Wear teach line after the first cold-season service: `Cold work wears 8x the warm multiplier; this machine took 1.6 extra wear points from 4 cold hours`, with a glossary link; before that the multiplier stays withheld.
- Season strip in the desk: `Repair spend $1,240 · Breakdowns 3 · Avoided starts 7 (est.) · Deferred jobs 2`.
- Primary flow: notice the band and the machine count -> open a machine row -> read reason and fuel chip -> pick a mitigation -> read cost and risk before/after -> Confirm -> next morning read the receipt stage -> adjust the plan or open the season strip.
- Empty state stays as written and gains `All machines warm tonight` when the list is non-empty but every band is Warm.

## Data and server needs

- `InfrastructureDeskView.machines` (`protocol.ts:2147-2159`) already carries `coldStartRiskPct`, `freezing`, `laidUp`, `mudWorkHours`, `condition` (`observe-views.ts:2820-2839`); add `fuelGrade` (summer/winter/mixed/unknown), `fuelL`, `fuelCapacityL`, `riskReason`, `coldExposureAvoidedPct` and `lastStartResult`.
- Publish a p10/p90 band and an estimate flag for the cold watch low: the weather day view already has `band.tMinC` (`protocol.ts:3227-3230`; `weather-strip.tsx:50-57`) while the winterisation projection carries only `forecastMinC` (`observe-views.ts:2970`; `protocol.ts:2200`).
- Give `refuel` a dry-run that returns `riskBeforePct`, `riskAfterPct`, `costCents` and the grade that will be stamped. The machinery domain already accepts `dry_run` (`registry.ts:234-251,818`; `dry-run.ts:59-66`) and the wrapper previews the result data (`dry-run.ts:40-60`), but the refuel result (`machinery-logistics.ts:1180-1205`) has no risk fields, so the preview cannot show the step.
- Project `appliedWearMultiplier` from the machine state (`machinery.ts:67`; `machinery-system.ts:506,531`) into `MachineView` (`protocol.ts:3011-3019` is the current fuel/winter block) or a dedicated wear projection.
- Publish a morning cold-start result per machine (started/struggled/down, cause, condition delta, delayed order id) so the receipt is not reconstructed from `MACHINE_BREAKDOWN` alerts (`observe-alerts.ts:4432`).
- Publish season counters for repair spend, breakdowns, avoided starts and deferred jobs, and feed them to `buildSeasonRecap` (`season-recap.ts:761-773`).
- Reconcile the persisted `coldStartRiskPct` (`observe-views.ts:2822`) with the recomputed value (`machinery.ts:761-768`) so one number is shown with one meaning.

## Accessibility

- Keyboard path today: Equipment desk -> Cold watch -> Refuel/Lay up button -> action dialog. There is no path from a machine row to its fleet row because the machine id is plain text, not a control (`equipment-desk.tsx:1173`).
- The band is a word plus a badge variant, not colour alone (`equipment-desk.tsx:1174-1184`), and the gauge has an accessible label (`equipment-desk.tsx:1245`); the percent is tabular (`equipment-desk.tsx:1185-1187`).
- The temperature uses tabular figures (`equipment-desk.tsx:1142`) but has no text band or estimate label, so the forecast is read as exact.
- The Refuel/Lay up buttons are `size="sm"` (`equipment-desk.tsx:1204,1224`), likely under the 44 px target; the row wraps (`equipment-desk.tsx:1172`) but no 360 px or axe check covers this card.
- The gauge reads "more is worse" (risk %) while gauges elsewhere read "more is better" (condition); pair it with the alert-threshold copy (`equipment-desk.tsx:1257`) so the direction is unambiguous.
- There is no animation on this card yet, so reduced motion has nothing to remove; the proposed receipt and band changes must stay static under reduced motion.

## Player mental model and learnability

- **Prerequisites:** engines need fuel, batteries and maintenance, and cold makes all three harder; the player can already read a condition gauge and a fuel tank.
- **Likely misconception:** that a machine either works or is broken. The condition gauge (`equipment-desk.tsx:280-286`), the risk band and the 25% threshold copy (`equipment-desk.tsx:1255-1261`) teach that reliability is a slow budget that cold accelerates, but without a reason line the player cannot tell fuel from wear.
- **First success:** refuelling one machine before a hard freeze and seeing it start while an untreated one struggles - not yet possible to observe because no morning result is published.
- **Teaching order:** cold watch -> fuel grade -> risk and reason -> mitigation -> morning result -> wear.
- **Safe practice:** a practice freeze where mitigation costs nothing and the lesson is the morning result; no such scenario exists on the desk today.

## Usability risks

- **The forecast low is read as exact** - prevention: band plus estimate label on every low; recovery: the morning result.
- **Risk reduction is read as a guarantee** - prevention: "lowers the chance", never "prevents", on every mitigation; recovery: the honest receipt.
- **The winter-diesel badge is read as "summer grade" when the field is merely unpublished** - prevention: say `Grade unknown` separately from `Summer grade`; recovery: the refuel receipt's stamped grade.
- **A breakdown is blamed on the machine's age** - prevention: the receipt names fuel, battery or temperature and the wear line; recovery: the service history.
- **A machine missing from the cold watch is read as safe** - prevention: show Warm rows and a warm count; recovery: the frost alert (`observe-alerts.ts:1632-1641`).
- **The mitigation is pressed twice and charged twice** - prevention: Confirm disables while the order is pending and the card shows the applied mitigation; recovery: the receipt linked from the journal.

## Emotional experience and pacing

- **Before:** responsible worry as the first freeze appears; the `Freezing` badge and the machine count are the first cue.
- **During:** absorbed triage - which machine, which mitigation, which job can wait; today the card gives no cost or risk step to compare, so the triage is guesswork.
- **After:** satisfaction when the morning starts clean, and a fair, explained sting when one does not; today neither is shown on the desk.
- **Peak and ending:** the peak is the morning start result across the fleet; the ending is the season repair total. Remove cheap drama: no engine-sputter loop and no random failure without a stated cause.

## Juice and feedback moments

- **Cold watch turns freezing** (level 1): the badge appears with text and the machine count; reduced motion: static; sound: none.
- **Mitigation pays off** (level 2): the risk chip steps down to the settled band and the receipt reads `started - risk reduced`; reduced motion: final chip; sound: none.
- **Morning start result** (level 2): each machine row settles to started or down in fleet order; reduced motion: all at once; sound: one short crank-and-catch, opt-in.

## Open questions

- Is the risk better as a word, a percentage, or both - and should the desk show the persisted stamp or the live recomputation?
- Should a player ever be allowed to gamble a start without mitigation, and how is the gamble framed against the 25% alert?
- Is the wear multiplier teachable without a service-history screen, given that only `appliedWearMultiplier` is stamped?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The cold watch shows the freezing-season state and the night low with a band and an estimate label.
- [ ] Each machine shows fuel grade, condition and a cold-start risk with its reason.
- [ ] A mitigation shows its cost and an estimated risk reduction before confirmation, and the morning result is honest.
- [ ] A cold-season breakdown posts a receipt with its cause and the delayed work order.
- [ ] A machine without usable data shows an honest unavailable risk, never a fabricated low.
- [ ] No raw tool name, JSON or machine id appears on a player surface; the mitigation dialog shows cost and estimated risk reduction before commitment and the morning result ends in a receipt.
- [ ] Litres are bounded with a unit chip and a sensible default, temperatures carry °C and a band, and risk reduction is always labelled an estimate.
- [ ] Machine options are grouped with disabled reasons, and no default is a machine already in a job.
- [ ] The cold watch and mitigation dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: refuelling lowers the estimated risk, a failed start posts a receipt with its cause and a delayed order, and a mitigation cannot be charged twice. Today only the band mapping is tested (`cold-watch.test.ts:1-13`).

## Core dependencies (out of scope)

- Freezing detection, cold-start risk, the upset magnitude (25%, `machinery.ts:1663`) and the cold wear multiplier (4x, `machinery.ts:206`) are engine calibration; the UI displays them and never recomputes them.
- Whether cold risk converts into breakdowns and whether the cold path is wired into the season are engine behaviour; the UI reports settled outcomes.
- Fuel pricing, repair quotes and work-order scheduling are engine systems; the UI shows what they settle.
- Forecast temperatures come from the weather engine; the UI always shows the band, never a false precise low.
