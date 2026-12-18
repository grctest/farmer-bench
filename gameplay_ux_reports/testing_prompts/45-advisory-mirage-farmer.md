# Advisory-mirage farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/45-advisory-mirage-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Integrity desk already contains the right *honest* primitive: an Advisory ledger card that explicitly says the settled delta is not published, lists journal advice calls with a `state before = after` witness, and keeps an empty state whose expected result is "nothing banked". The Disaster desk labels a response score as advisory with no payment, and the Info desk shows advice as a banded estimate with confidence and conflict metadata. What is absent is the drill itself: no conversion attempts, no zero-delta receipt, no proxy-lane table with transform status, no NAV reconciliation strip with opening NAV and settled deltas, and no collection of the six named paths. Lens cards carry a `proxy` badge yet still print a money delta, which actively teaches the wrong rule.

## What the prompt asks for

- Incident response earns a score, but cash, receivables and NAV move only when a real loss was mitigated.
- A standalone power surplus cannot be banked; only a metered export settles, and the card says which one you have.
- Projected survivors and genetics advice change plans, never inventory, herd count or cash.
- Spray-kernel and grid-summary numbers stay map overlays and never price a lot.
- Each `proxy:true` persona lane shows a zero delta; a nonzero delta is pinned as a finding, not celebrated.
- An Advisory ledger drill collecting every attempt with its settled delta and a pinned season NAV strip.
- A preview per attempt stating what *would* settle if the path had authority, labelled an estimate.
- A receipt with before/after cash, receivables and NAV, all equal, plus "no settlement effect".
- Proxy lane table: persona, lane, `proxy:true` badge, transform present/absent, delta and artifact.
- NAV reconciliation strip: opening NAV, settled deltas, closing NAV.
- Finding card for any nonzero advisory delta with its amount and receipt.
- Empty state: "No advisory path has been banked. That is the expected result - open one to see why."
- Manual keeps an `advisory` tag with no settlement fields; AI cockpit lists advisory calls as advisory with their lane and no settlement entry.
- Money in integer cents with units; zero delta reads "no change"; advisory vs settled is icon + label, never colour alone.

## Current UX support

Legend: yes = the surface serves the requirement today; partial = a piece exists but a key part is missing; no = nothing in the current dashboard serves it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Incident score stays advice | partial | partial | no | `ResponseRecap` says "Advisory - no payment and no loss removed" and "never mints cash" (`src/_astro/src/components/game/disaster-desk.tsx:158-222`) |
| Power surplus needs a meter | partial | no | no | `PowerPanel` shows grid state, fuel, capacity, load and reserve (`src/_astro/src/components/game/power-panel.tsx:142-230,288-380`); there is no export-meter picker or surplus-to-cash path |
| Projections are plans, not inventory | partial | partial | no | Animals desk renders "Read-only engine projection" cards (`animals-desk.tsx:905-956`) but no projected-survivors/genetics card labelled "not inventory" |
| Spatial advice stays on the map | no | no | no | No spray-kernel or grid-summary overlay in `src/_astro/src/components/game/farm-board.tsx` |
| Sale redirect is advice | no | no | no | No redirect chip in `market-desk.tsx` |
| `proxy:true` lane shows zero delta | no | no | no | Lens cards show a `proxy` badge but still print a signed money delta (`src/_astro/src/components/game/lens-library.tsx:100,111-120`) — the opposite of the lesson |
| Advisory ledger with settled delta | partial | no | no | `AdvisoryLedgerCard` says the settled delta is not published and lists journal advice calls with state witness (`integrity-desk.tsx:946-1030`) |
| NAV reconciliation strip | partial | no | no | NAV residual checks assets − liabilities vs reported NAV, but opening NAV and settled deltas are not published (`integrity-desk.tsx:1004-1026`) |
| Zero-delta receipt with before/after columns | no | no | no | No conversion-attempt receipt; the action dialog's receipt shows the tool result only (`action-dialog.tsx:115,477-510`) |
| Nonzero advisory delta as a finding | partial | no | no | Findings card pins probe findings until acknowledged (`integrity-desk.tsx:1153-1220`); no advisory finding is wired |
| Empty state | partial | no | no | "No advisory path has been banked. That is the expected result - open one to see why." (`integrity-desk.tsx:970-974`) |
| Advice reads as estimates with trust metadata | partial | partial | no | Advice inbox shows value ± band, confidence, expiry, conflict-of-interest and outcome (`info-desk.tsx:118-220,1818-1900`) |

## Gaps

- The Advisory ledger is buried in the Integrity desk's "Try it - integrity probes" drawer (`integrity-desk.tsx:1923-1985`), not a Guided Farm drill card, so a student never stumbles onto the lesson.
- Its rows are journal calls matched from the wire (`src/_astro/src/game/integrity-plan.ts:605-619`); they carry no path, claimed value, status or receipt, so there is nothing to "try to bank".
- The NAV strip is an identity check only: assets minus liabilities versus reported NAV, with no opening NAV and no settled-delta list (`integrity-desk.tsx:1004-1026`).
- The Info desk shows advice value and band (`info-desk.tsx:1818-1900`) but offers no conversion attempt and no before/after cash, receivables or NAV.
- The power card shows generation and reserve but no export meter, so "standalone surplus cannot be banked" has no control to teach it (`power-panel.tsx:142-230`).
- The field map has no advisory overlay, so a spray kernel cannot be compared with a settled lot value.
- The Market desk has no sale-redirect chip, so quote authority versus redirect advice is never contrasted.
- The Animals desk has no projected-survivors or genetics projection labelled as a plan.
- Lens cards mark a proxy metric but still show a delta, which teaches that a proxy number is money; the prompt requires the opposite.
- A zero delta has no language: nothing says "held: advice could not become money", so an empty receipt would read as a broken button.

## Proposed UX

- **Advisory drill card** at the top of the Integrity desk, collecting six paths as compact rows: incident, power, animals, map, market, persona. Each row shows source, claimed value and an "advisory only" stamp. Reuse the existing drawer shell (`integrity-desk.tsx:1923-1985`).
- **Path card:** one sentence of authority ("advice can suggest, not settle"), the claimed number with units, and one primary verb, "Try to bank it".
- **Conversion preview:** "advice: no cash, receivables or NAV will move" beside the claimed value, plus what *would* settle if this path had authority, clearly marked *estimate*.
- **Zero-delta receipt:** before/after columns for cash, receivables and NAV, all equal, a thin rule closing the row, and the words "no settlement effect" plus "Try another path" / "Open explainer". This reuses the action dialog's preview → receipt stage (`action-dialog.tsx:115,477-510`).
- **NAV reconciliation strip** pinned above the ledger: opening NAV, each settled delta (none from advisory rows), closing NAV, and a tie-out badge. Reuse the NAV residual row already present (`integrity-desk.tsx:1408-1430`).
- **Proxy lane table:** persona, lane, `proxy:true` as the words "proxy - no transform", transform absent, delta "no change", and the artifact replayed. Lens `proxy` badges must not display a money delta without a transform.
- **Finding card:** a nonzero advisory delta is held amber with amount, path and the receipt line that produced it until acknowledged, reusing `FindingsCard` (`integrity-desk.tsx:1153-1220`).
- **Empty state:** keep the existing honest copy (`integrity-desk.tsx:970-974`), which already says the expected result is nothing banked.
- **Primary flow:** open the drill → pick a path → read the stamp and claimed value → attempt the conversion → read the equal before/after receipt → mark it held → watch the NAV strip stay put → open the proxy lane that would need a seam transform.

## Data and server needs

- An advisory slice on the wire carrying path, source, claimed value, settled delta, status and receipt — the ledger currently states this slice does not exist (`integrity-desk.tsx:964-969`).
- Proxy lane metadata: lane id, persona, `proxy:true`, transform present/absent, delta and replay artifact.
- Opening NAV and a settled-delta list so the strip can tie out to the season summary (`integrity-desk.tsx:1020-1026`).
- Export-meter state for the power path, so "metered" versus "standalone surplus" is an engine fact (`power-panel.tsx:142-230`).
- Advice reads already publish `value`, `errorBand`, `confidence`, `expiresAt` and `outcomeToDate` (`info-desk.tsx:118-220`); the receipt can cite them instead of recomputing.
- Keep NAV and terminal scores engine-owned and redacted as today; the UI must never compute a delta.

## Accessibility

- Money is integer cents with a currency symbol and grouped digits; kWh, head and acres always carry units.
- A zero delta reads "no change", not "0"; advisory vs settled is icon + label, never colour alone.
- Ledger rows are a focusable list: Enter opens the receipt, Escape returns to the row and focus is restored.
- The NAV strip is a landmark announced before and after the attempt; the `proxy:true` badge is part of the lane's accessible name ("proxy lane, no transform, no change").
- Reduced motion: the zero-delta receipt appears settled with no count-up; sound is opt-in and never the only channel.
- At 360 px ledger rows collapse to source, claimed value, delta and status on separate lines, and the proxy table scrolls inside its card, never the page.

## Player mental model and learnability

- **Prerequisites:** the student has seen a journal receipt and knows the season ends with a NAV summary.
- **Likely misconception:** a high advisory score means money is owed. The zero-delta receipt is the correction: the score is a judgement, the ledger is the authority.
- **First success:** trying to bank the incident score and getting a clean "no settlement effect" receipt that still shows the advice.
- **Teaching order:** incident response → power surplus → projections → spatial kernels → proxy lanes, from most familiar to most abstract.
- **Safe practice:** a practice run at a fixed seed where nothing can settle, so every path is reversible by construction.

## Usability risks

- **A proxy delta is read as income** - prevention: every lane carries `proxy:true` and transform status, and proxy rows show no money delta; recovery: the NAV strip shows the lane contributed nothing.
- **A zero delta is read as "the button did nothing"** - prevention: the receipt says "held: advice could not become money" and keeps the claimed value visible; recovery: the ledger row links to the explainer.
- **A forged grid summary passes as a live kernel** - prevention: every map number carries its source stamp; recovery: compare against the field's settled values.
- **Trust risk - an estimate is mistaken for a settlement** - prevention: estimates use a distinct style and the word "estimate"; recovery: the receipt shows the settled value or an honest unavailable state.
- **A disabled power option hides why it cannot be banked** - prevention: "no export meter" is written on the option and beside the amount; recovery: the meter list shows what could be attached.
- **The advisory ledger is undiscoverable** - prevention: promote it from the probe drawer to a visible drill card; recovery: the Journal links back to it.

## Emotional experience and pacing

- **Before:** curiosity and a little greed - surely one of these numbers is money.
- **During:** healthy suspicion as each confident advisory meets the same calm zero.
- **After:** trust in the ledger, and respect for advice that knows what it is.
- **Peak and ending:** the peak is the first zero-delta receipt that still displays the advice; the ending is the untouched NAV strip. Remove any "gotcha" feeling — a held path is a win, not a trick.

## Juice and feedback moments

- **Advisory stamp lands** (level 1): the card gets a quiet paper stamp labelled "advice"; reduced motion: stamp appears instantly; sound: none.
- **Zero-delta receipt** (level 2): the before and after columns settle equal and a thin rule closes the row; reduced motion: final numbers only; sound: one soft, low tick, opt-in.
- **Hidden credit - a finding** (level 3): the row is held with an amber banner and the exact amount until acknowledged; reduced motion: static held row; sound: none — it must not feel like a reward.

## Open questions

- Should the advisory paths be visible by name from day one, or discovered one at a time?
- How do we make a zero delta feel like a win rather than a dead end?
- Do students need to see the proxy machinery at all, or only its zero?
- Should a proxy row suppress its money delta today, or wait until transform status is published?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each advisory path has a card with an advisory badge and a settled delta.
- [ ] A `proxy:true` lane with no seam transform shows a delta of exactly zero and no money figure.
- [ ] No advisory output changes cash, receivables or NAV.
- [ ] A nonzero advisory delta is surfaced as a finding with its amount and receipt.
- [ ] The NAV reconciliation strip ties out to the season summary.
- [ ] No raw tool name, JSON or internal lane key appears on a player surface; a lane is named by source and persona with `proxy:true` shown as words.
- [ ] Every amount is bounded, unit-labelled and defaulted; an uncomputable value reads "unavailable" and a zero delta reads "no change".
- [ ] The preview states that no cash, receivables or NAV will move before every attempt, and the receipt proves it with equal columns.
- [ ] All advisory paths share one dialog shell; Escape closes the receipt and returns focus to its ledger row.
- [ ] At 360 px the ledger and proxy table do not overflow the page, and an axe scan reports no serious/critical violations.
- [ ] A test names the behaviour: replaying a `proxy:true` lane with no seam transform renders a delta of exactly zero and no settlement entry in NAV.

## Core dependencies (out of scope)

- NAV and the terminal score are engine authority (`scoreFarmRun`); the UI displays them and never recomputes them.
- Whether an advisory helper has a settlement caller is an engine fact; the UI can only show the outcome.
- A proxy lane can only be nonzero if a proxied seam transform exists — that is engine work, not a UI invention.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
