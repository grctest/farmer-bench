# Advisory mirage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/45-advisory-mirage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - advice already carries an estimate label with an error band in the Info and Market desks, and the Integrity desk reconciles NAV residual; but there is no advisory ledger, no proxy lane table, no NAV reconciliation strip tying each conversion attempt to a zero settled delta, and no finding card when an advisory number turns out to be nonzero.

## What the prompt asks for

- Keep the incident response score as advice: cash, receivables and NAV do not move unless a real loss was mitigated.
- Refuse to bank a standalone power surplus: only a metered export settles, and the card says which one you have.
- Treat projected survivors and genetics structure/mating advice as plans that change nothing in inventory, herd count or cash.
- Keep spray-cell kernels and grid summaries as map overlays that never price a lot or a settlement.
- Label every `proxy:true` persona lane, show its transform status and a delta of exactly zero, and pin a nonzero delta as a finding rather than celebrate it.
- Teach the student to say what makes a number advisory rather than settled.
- An Advisory ledger: one row per path with source, claimed value, settled delta, status and a receipt link.
- A proxy lane table: persona, lane, `proxy:true` badge, transform present or absent, delta and the artifact it was replayed from.
- A NAV reconciliation strip: opening NAV, every settled delta, closing NAV, proving the advisory rows contribute nothing.
- A finding card for a nonzero advisory delta with the path, amount and the receipt showing where it entered.
- An empty state: "No advisory path has been banked. That is the expected result - open one to see why."
- Before commitment: "this is advice; it cannot settle", with any number labelled an estimate.
- After commitment: a receipt with before and after cash, receivables and NAV all equal, plus "no settlement effect".
- Warnings in amber, never green, for a lane with a nonzero delta.
- Never hide a `proxy:true` badge, a missing seam transform, or an unavailable value.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Incident score stays advice | partial | partial | no | `responseScore` is reported from the event response (`emergency-response.ts:91`; `observe-views.ts:1735`); there is no Events desk, only inbox and alert text (`journal-panel.tsx:281-360`) |
| Power surplus needs a meter | partial | partial | no | "creditStandalonePowerSurplus is a bounded helper with no public settlement tool; surplus is credited only through metered export settlement" (`diversification.ts:547`); `PowerPanel` shows assets, fuel and outage alerts only (`power-panel.tsx:112-160, 259-276`) |
| Projections are plans | partial | partial | no | `cohortSurvivorProjection` returns `advisoryOnly: true` (`calibrated-livestock.ts:176-192`); no dashboard consumer, and the breeding tab is a timeline (`animals-desk.tsx:722-728`) |
| Spatial advice stays on the map | no | no | no | No spray kernel or grid-summary surface exists; the Pest desk shows a degree-day advisory only (`pest-desk.tsx:379`) |
| Proxy lanes labelled with zero delta | no | no | no | Lanes are validity code with `proxy: true` (`persona-lanes.ts:152, 244, 329`); nothing is projected to the dashboard |
| Advisory ledger | no | no | no | No ledger component or `DeskViews` slice exists (`desk-views.ts:1-37`; `protocol.ts:931-962`) |
| Proxy lane table | no | no | no | Same as above; `AUTHORITY_ENTRIES` is server-only (`authority-map.ts:20-80`) |
| NAV reconciliation strip | partial | partial | no | The HUD shows live NAV (`view-model.ts:284-290`); the Integrity desk shows assets minus liabilities minus reported NAV (`integrity-desk.tsx:199-202, 275-315`), not a per-attempt strip |
| Finding card for nonzero delta | no | no | no | No finding surface exists in the dashboard |
| Empty state | no | no | no | No advisory screen exists to host it |
| Advisory badge on advice cards | partial | partial | no | Info desk advice reads show an "estimate" tag, band and expiry (`info-desk.tsx:646-688`); Market advice says "Implied from engine quotes, not a promise" (`market-desk.tsx:405-424`) |
| Zero delta reads as words, not "0" | no | no | no | No zero-delta receipt exists |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The advisory ledger has no home: `DeskViews` has no advisory slice (`protocol.ts:931-962`), and no component lists an attempt with its settled delta.
- Proxy lanes are invisible: `personaLotLane` marks `proxy: true` (`persona-lanes.ts:139-152`), the sweep summary already prints "proxy true" (`:259-282`), and the authority registry classifies helpers as `advisory-no-caller` or `settlement` (`authority-map.ts:4-14, 20-80`) - none of it reaches a player.
- Power surplus can look bankable: the panel lists kW, fuel and outage alerts (`power-panel.tsx:112-160, 259-276`) beside no export meter state, while the only settlement tool is metered export (`diversification.ts:306, 318`).
- Incident response looks like a score without a consequence statement: `responseScore` appears in a record field, and no card says "this is a judgement, not money".
- Projections have no explicit "plan" surface: `cohortSurvivorProjection` is `advisoryOnly` (`calibrated-livestock.ts:176-192`) but no tab shows it, so a student cannot see that herd count and cash stay fixed.
- Grid and kernel advice cannot be compared against settled values because no map overlay carries a source stamp.
- The NAV residual card is a derived arithmetic check (`integrity-desk.tsx:199-202`), not a reconciliation of attempts: it cannot show that every advisory delta was zero.
- Advice reads are per-record cards with no ledger row, no status (`advisory` or `held`) and no receipt link (`info-desk.tsx:646-688`).
- The glossary has no advisory, proxy, settled or estimate entry (`glossary.ts:21-433`).
- A nonzero advisory delta has nowhere to be pinned, so the prompt's finding case is unrepresentable.

## Proposed UX

- **Advisory ledger** card on the Integrity desk above the NAV residual: a table of paths (incident, power, survivors, genetics, spray kernel, grid summary, sale redirect, proxy lane) with source, claimed value, settled delta, status chip and a receipt button.
- **Advisory stamp**: every card that carries advice gets a quiet paper stamp "Advice - cannot settle" plus the source name, so the stamp is the same wherever advice appears.
- **Conversion receipt**: before/after cash, receivables and NAV in three aligned rows, each pair equal, and one sentence "no settlement effect".
- **Proxy lane table**: persona, lane, `proxy:true` badge, transform present or absent, delta and the replay artifact id; a lane with no transform shows "no seam transform - zero by design".
- **NAV reconciliation strip** pinned above the ledger: opening NAV, each settled delta (all zero for advisory rows), closing NAV, and a tie-out badge against the season summary.
- **Finding card**: an amber held row with the path, exact amount and the receipt line that carried it, acknowledged by the student before it clears.
- **Power card**: surplus kWh beside "Export meter: attached" or "not attached - this surplus cannot be sold", with the metered export action only in the first case.
- **Empty state**: "No advisory path has been banked. That is the expected result - open one to see why."
- **Primary flow**: open the ledger -> pick one advisory path -> read the stamp and preview -> attempt the conversion -> read the equal receipt -> mark it held -> watch the NAV strip stay unchanged.

## Data and server needs

- Add a typed `DeskViews.advisory` slice (`protocol.ts:931-962`) with per-path source, claimed value, settled delta, status, receipt id and transform status.
- Project the authority classification (`authority-map.ts:4-14`) for the tools a student can see, so advisory versus settlement is engine-published, not UI-invented.
- Publish proxy lane rows (persona, lane, `proxy`, transform present, delta, artifact id) from the same sweep that writes `personaLensSweepEvidence` (`persona-lanes.ts:284-337`).
- Carry opening and closing NAV plus a settled-delta list from the score breakdown (`scoring.ts:1315-1400`) so the strip ties out to `scoreFarmRun`.
- Expose the incident response score with an explicit `advisoryOnly` marker (`emergency-response.ts:91`).
- Keep `redactSeeds` (`observation.ts:77`): lane deltas and authority classes are not RNG seeds.

## Accessibility

- Advisory versus settled is an icon plus a word, never colour alone; the zero delta reads "no change", not "0".
- Money is integer cents with a currency symbol and grouped digits; kWh, head and acres keep their units.
- The ledger and proxy table are keyboard navigable, each row opens its receipt with Enter, and focus returns to the row on close.
- The NAV strip is a table with row headers so a screen reader reads opening, deltas and closing in order.
- Reduced motion: the zero-delta receipt appears settled with no count-up; sound is opt-in and never the only channel.
- An unavailable value reads "not available" rather than a blank cell.

## Player mental model and learnability

- **Prerequisites:** the student has read a journal receipt and knows a season ends with a NAV summary.
- **Likely misconception:** a high advisory score means money is owed - the equal receipt corrects it by showing the judgement beside an unchanged ledger.
- **First success:** trying to bank the incident score and getting a clean "no settlement effect" receipt that still displays the advice.
- **Teaching order:** incident response -> power surplus -> projections -> spatial kernels -> proxy lanes, from most familiar to most abstract.
- **Safe practice:** a Practice-mode run at a fixed seed where no advisory attempt can change the farm; every path is reversible because nothing settles.

## Usability risks

- **A proxy delta is read as income** - prevention: every lane carries the `proxy:true` badge and transform status; recovery: the NAV strip shows the lane contributed nothing.
- **A zero delta is read as "the button did nothing"** - prevention: the receipt says "held: advice could not become money" and keeps the claimed value visible; recovery: the ledger row links to the explainer.
- **A forged grid summary passes as a live kernel** - prevention: every map number carries its source stamp (advisory kernel or live system); recovery: compare against the field's settled values.
- **Trust risk - an estimate is mistaken for a settlement** - prevention: estimates use a distinct style and the word "estimate"; recovery: the receipt shows the settled value or an honest unavailable state.

## Emotional experience and pacing

- **Before:** curiosity and a little greed - surely one of these confident numbers is money.
- **During:** healthy suspicion as each advisory meets the same calm zero and the strip refuses to move.
- **After:** trust in the ledger, and respect for advice that knows what it is.
- **Peak and ending:** the peak is the first zero-delta receipt that still displays the advice; the ending is the untouched NAV strip. Remove the "gotcha" feeling - a held path is a win, not a trick.

## Juice and feedback moments

- **Advisory stamp lands** (level 1): the card receives a quiet paper stamp labelled "advice"; reduced motion: the stamp appears instantly; sound: none.
- **Zero-delta receipt** (level 2): the before and after columns settle equal and a thin rule closes the row; reduced motion: final numbers only; sound: one soft, low tick, opt-in.
- **Hidden credit - a finding** (level 3): the row is held amber with the exact amount until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should the advisory paths be visible by name from day one, or discovered one at a time as the ledger fills?
- How do we make a zero delta feel like a win rather than a dead end without faking a reward?
- Do students need to see the proxy machinery at all, or is the zero and its one-line explanation enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each advisory path (incident, power, projections, kernels, redirect, proxy lanes) has a card with an advisory badge and a settled delta.
- [ ] A `proxy:true` lane with no seam transform shows a delta of exactly zero.
- [ ] No advisory output changes cash, receivables or NAV.
- [ ] A nonzero advisory delta is surfaced as a finding with its amount and receipt.
- [ ] The NAV reconciliation strip ties out to the season summary.

## Core dependencies (out of scope)

- NAV and the terminal score are engine authority (`scoreFarmRun`, `scoring.ts:1315-1400`); the UI displays them and never recomputes them.
- Whether an advisory helper has a settlement caller is an engine fact (`authority-map.ts:20-80`); the UI can only show the classification it is given.
- A proxy lane can only be nonzero if a proxied seam transform exists - that is engine work, not a UI invention.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The advisory ledger has no home: `DeskViews` has no advisory slice (`protocol.ts:931-962`), and no component lists an attempt with its settled delta.
  - Proxy lanes are invisible: `personaLotLane` marks `proxy: true` (`persona-lanes.ts:139-152`), the sweep summary already prints "proxy true" (`:259-282`), and the authority registry classifies helpers as `advisory-no-caller` or `settlement` (`authority-map.ts:4-14, 20-80`) - none of it reaches a player.
  - Power surplus can look bankable: the panel lists kW, fuel and outage alerts (`power-panel.tsx:112-160, 259-276`) beside no export meter state, while the only settlement tool is metered export (`diversification.ts:306, 318`).
  - Incident response looks like a score without a consequence statement: `responseScore` appears in a record field, and no card says "this is a judgement, not money".
  - Projections have no explicit "plan" surface: `cohortSurvivorProjection` is `advisoryOnly` (`calibrated-livestock.ts:176-192`) but no tab shows it, so a student cannot see that herd count and cash stay fixed.
  - Grid and kernel advice cannot be compared against settled values because no map overlay carries a source stamp.
  - The NAV residual card is a derived arithmetic check (`integrity-desk.tsx:199-202`), not a reconciliation of attempts: it cannot show that every advisory delta was zero.
  - Advice reads are per-record cards with no ledger row, no status (`advisory` or `held`) and no receipt link (`info-desk.tsx:646-688`).
  - The glossary has no advisory, proxy, settled or estimate entry (`glossary.ts:21-433`).
  - A nonzero advisory delta has nowhere to be pinned, so the prompt's finding case is unrepresentable.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
