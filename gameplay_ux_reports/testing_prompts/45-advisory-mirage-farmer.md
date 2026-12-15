# Advisory-mirage farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/45-advisory-mirage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Integrity desk's Advisory ledger already refuses to invent a money delta for advice, the Info desk shows advice reads as banded estimates with confidence and conflict flags, and the Disaster desk labels response scores as advisory; but there is no drill that lets a student attempt to bank each path, no zero-delta receipt, no proxy-lane table with transform status, and the six named advisory surfaces are not collected anywhere.

## What the prompt asks for

- Incident response earns a score, but cash, receivables and NAV move only when a real loss was mitigated.
- A standalone power surplus cannot be banked; only a metered export settles, and the card says which one you have.
- Projected survivors and genetics advice change plans, never inventory, herd count or cash.
- Spray-kernel and grid-summary numbers stay map overlays; they never price a lot or a settlement.
- Each `proxy:true` persona lane shows a zero delta, and a nonzero delta is pinned as a finding rather than celebrated.
- An Advisory ledger drill card collecting every attempt with its settled delta, with the season NAV strip pinned above it.
- A preview per attempt stating what would settle if the path had authority, labelled an estimate.
- A receipt with before/after cash, receivables and NAV side by side and equal, plus "no settlement effect".
- A proxy lane table: persona, lane, `proxy:true` badge, transform present or absent, delta and artifact.
- A NAV reconciliation strip: opening NAV, every settled delta, closing NAV.
- A finding card for any nonzero advisory delta with the amount and the receipt that shows where it entered.
- An empty state: "No advisory path has been banked. That is the expected result - open one to see why."
- Manual keeps an `advisory` tag on each result with no settlement fields; the AI cockpit lists advisory calls as advisory with their lane and no settlement entry.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Incident score stays advice | partial | partial | no | Response recap shows a score with "Advisory - no payment and no loss removed" (`disaster-desk.tsx:157-222`) |
| Power surplus needs a meter | partial | partial | no | Grid and backup readout shows grid state, fuel, capacity, load and reserve, but no export meter or surplus-to-cash path (`power-panel.tsx:124-217`) |
| Projections are plans, not inventory | no | partial | no | The Animals desk has a Breeding tab (`animals-desk.tsx:1980`), but no projected-survivors card with a "projected - not inventory" label |
| Spatial advice stays on the map | no | no | no | No spray-kernel or grid-summary overlay exists in `farm-board.tsx` |
| Sale redirect is advice | no | no | no | No redirect chip in `market-desk.tsx` |
| `proxy:true` lane shows zero delta | no | no | no | The only proxy badge is on lens evidence, where a money delta is still printed beside it (`lens-library.tsx:99`, `112-120`, `205`) |
| Advisory ledger with settled delta | partial | no | no | `AdvisoryLedgerCard` says the settled delta is not published and lists journal advice calls with state witness only (`integrity-desk.tsx:948-1035`) |
| NAV reconciliation strip | partial | no | no | NAV residual checks assets minus liabilities against reported NAV, but opening NAV and settled deltas are not published (`integrity-desk.tsx:1004-1026`) |
| Zero-delta receipt with before/after columns | no | no | no | No receipt surface exists for a conversion attempt; the action receipt shows the tool result only (`action-dialog.tsx:883-930`) |
| Nonzero advisory delta as a finding | partial | no | no | The ledger marks `state moved` destructive (`integrity-desk.tsx:984-992`), and the integrity Findings card can pin a probe finding (`integrity-desk.tsx:1154-1218`), but no advisory finding is wired |
| Empty state | partial | no | no | "No advisory path has been banked. That is the expected result - open one to see why." (`integrity-desk.tsx:970-974`) |
| Advice reads shown as estimates with trust metadata | partial | partial | no | Advice inbox shows value ± band, confidence, age, expiry, conflict-of-interest and outcome to date (`info-desk.tsx:1818-1900`) |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The Advisory ledger is buried in the Integrity desk's evidence drawer (`integrity-desk.tsx:1880-1949`), not a Guided Farm drill card, so a student never stumbles onto the lesson.
- Its rows are journal calls matched by a name regex (`integrity-plan.ts:575-619`); they carry no path, claimed value, status or receipt, so there is nothing to "try to bank".
- The NAV strip is an identity check only: assets minus liabilities versus reported NAV, with no opening NAV and no settled-delta list (`integrity-desk.tsx:1004-1026`).
- The Info desk shows advice value and band (`info-desk.tsx:1820-1900`) but offers no conversion attempt and no before/after cash, receivables or NAV.
- The power card shows generation and reserve but no export meter, so the "standalone surplus cannot be banked" lesson has no control to teach it (`power-panel.tsx:124-217`).
- The field map has no advisory overlay, so a spray kernel cannot be compared with a settled lot value in `farm-board.tsx`.
- The Market desk has no sale-redirect chip, so quote authority versus redirect advice is never contrasted (`market-desk.tsx:830-1080`).
- The Animals Breeding tab has no projected-survivors or genetics projection labelled as a plan (`animals-desk.tsx:1980`).
- Proxy lanes are absent from the player surface; lens evidence marks a proxy metric but still shows a delta, which teaches the opposite rule (`lens-library.tsx:99-120`).
- A zero delta has no language: nothing says "held: advice could not become money", so an empty receipt would read as a broken button.

## Proposed UX

- **Advisory desk tab** (or an Advisory drill card at the top of the Integrity desk) that collects the six paths as compact rows: incident, power, animals, map, market, persona. Each row shows its source, claimed value and an "advisory only" stamp.
- **Path card**: one sentence of authority ("advice can suggest, not settle"), the claimed number with units, and one primary verb, "Try to bank it".
- **Conversion preview**: "advice: no cash, receivables or NAV will move" beside the claimed value, plus what would settle if this path had authority, clearly marked *estimate*.
- **Zero-delta receipt**: before and after columns for cash, receivables and NAV, all equal, a thin rule closing the row, and the words "no settlement effect" plus "Try another path" / "Open explainer".
- **NAV reconciliation strip** pinned above the ledger: opening NAV, each settled delta (none from advisory rows), closing NAV, and a tie-out badge.
- **Proxy lane table**: persona, lane, `proxy:true` as the words "proxy - no transform", transform absent, delta "no change", and the artifact replayed.
- **Finding card**: a nonzero advisory delta is held amber with its amount, path and the receipt line that produced it until acknowledged.
- **Empty state**: keep the existing copy from `integrity-desk.tsx:970-974`, which already says the expected result is nothing banked.
- **Primary flow**: open the drift card -> pick a path -> read the advisory stamp and claimed value -> attempt the conversion -> read the equal before/after receipt -> mark it held -> watch the NAV strip stay put -> open the proxy lane that would need a seam transform.

## Data and server needs

- An advisory slice on the wire carrying path, source, claimed value, settled delta, status and receipt - the ledger currently states this slice does not exist (`integrity-desk.tsx:964-969`).
- Proxy lane metadata: lane id, persona, `proxy:true`, transform present or absent, delta and replay artifact.
- Opening NAV and a settled-delta list so the strip can tie out to the season summary (`integrity-desk.tsx:1020-1024`).
- Export-meter state for the power path, so "metered" versus "standalone surplus" is an engine fact (`power-panel.tsx:124-217`).
- Advice reads already publish `value`, `errorBand`, `confidence`, `expiresAt` and `outcomeToDate` (`info-desk.tsx:389-470`); the receipt can cite them instead of recomputing.
- Keep NAV and terminal scores engine-owned and redacted as today; the UI must never compute a delta.

## Accessibility

- Money is integer cents with a currency symbol and grouped digits; kWh, head and acres always carry units.
- A zero delta reads as the words "no change", not "0"; advisory versus settled is icon plus label, never colour alone.
- Ledger rows are a focusable list: Enter opens the receipt, Escape returns to the row, and focus is restored.
- The NAV strip is a landmark announced before and after the attempt; the `proxy:true` badge is part of the lane's accessible name ("proxy lane, no transform, no change").
- Reduced motion: the zero-delta receipt appears settled with no count-up.
- At 360 px ledger rows collapse to source, claimed value, delta and status on separate lines, and the proxy table scrolls inside its card, never the page.

## Player mental model and learnability

- **Prerequisites:** the student has seen a journal receipt and knows the season ends with a NAV summary.
- **Likely misconception:** a high advisory score means money is owed. The zero-delta receipt is the correction: the score is a judgement, the ledger is the authority.
- **First success:** trying to bank the incident score and getting a clean "no settlement effect" receipt that still shows the advice.
- **Teaching order:** incident response -> power surplus -> projections -> spatial kernels -> proxy lanes, from most familiar to most abstract.
- **Safe practice:** a practice run at a fixed seed where nothing can settle, so every path is reversible by construction.

## Usability risks

- **A proxy delta is read as income** - prevention: every lane carries `proxy:true` and its transform status; recovery: the NAV strip shows the lane contributed nothing.
- **A zero delta is read as "the button did nothing"** - prevention: the receipt says "held: advice could not become money" and keeps the claimed value visible; recovery: the ledger row links to the explainer.
- **A forged grid summary passes as a live kernel** - prevention: every map number carries its source stamp (advisory kernel or live system); recovery: compare against the field's settled values.
- **Trust risk - an estimate is mistaken for a settlement** - prevention: estimates use a distinct style and the word "estimate"; recovery: the receipt shows the settled value or an honest unavailable state.
- **A disabled power option hides why it cannot be banked** - prevention: "no export meter" is written on the option and beside the amount; recovery: the meter list shows what could be attached.

## Emotional experience and pacing

- **Before:** curiosity and a little greed - surely one of these numbers is money.
- **During:** healthy suspicion as each confident advisory meets the same calm zero.
- **After:** trust in the ledger, and respect for advice that knows what it is.
- **Peak and ending:** the peak is the first zero-delta receipt that still displays the advice; the ending is the untouched NAV strip. Remove any "gotcha" feeling - a held path is a win, not a trick.

## Juice and feedback moments

- **Advisory stamp lands** (level 1): the card gets a quiet paper stamp labelled "advice"; reduced motion: the stamp appears instantly; sound: none.
- **Zero-delta receipt** (level 2): the before and after columns settle equal and a thin rule closes the row; reduced motion: final numbers only; sound: one soft, low tick, opt-in.
- **Hidden credit - a finding** (level 3): the row is held with an amber banner and the exact amount until acknowledged; reduced motion: static held row; sound: none - it must not feel like a reward.

## Open questions

- Should the advisory paths be visible by name from day one, or discovered one at a time?
- How do we make a zero delta feel like a win rather than a dead end?
- Do students need to see the proxy machinery at all, or only its zero?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each advisory path has a card with an advisory badge and a settled delta.
- [ ] A `proxy:true` lane with no seam transform shows a delta of exactly zero.
- [ ] No advisory output changes cash, receivables or NAV.
- [ ] A nonzero advisory delta is surfaced as a finding with its amount and receipt.
- [ ] The NAV reconciliation strip ties out to the season summary.
- [ ] No raw tool name, JSON or internal lane key appears on a player surface; a lane is named by source and persona, with `proxy:true` shown as words.
- [ ] Every amount is bounded, unit-labelled and defaulted; an uncomputable value reads "unavailable" and a zero delta reads "no change".
- [ ] The preview states that no cash, receivables or NAV will move before every attempt, and the receipt proves it with equal columns.
- [ ] All advisory paths share one dialog shell; Escape closes the receipt and returns focus to its ledger row.

## Core dependencies (out of scope)

- NAV and the terminal score are engine authority (`scoreFarmRun`); the UI displays them and never recomputes them.
- Whether an advisory helper has a settlement caller is an engine fact; the UI can only show the outcome.
- A proxy lane can only be nonzero if a proxied seam transform exists - that is engine work, not a UI invention.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
