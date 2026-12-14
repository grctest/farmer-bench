# Gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infra-06-gate.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the `infrastructure.gates` and `infrastructure.perimeter` projection (`observe-views.ts:2354-2394`), its typed contract (`observe.ts:2774-2805`) and a Gate access card in the Security desk (`security-desk.tsx:193-357`, mounted at `security-desk.tsx:585`) now show condition, due/overdue, served scope, lock install, one access entry and the theft contribution, but there is still no lock/unlock action, no per-gate latch state, no worker or machine allow-list, no gate-based crop-field blocking, no repair receipt, no night gate warning and no 140-day deadline alert.

## What the prompt asks for

- Show gate condition, the 140-day inspection clock and the failed state in one card.
- Make access and security consequences concrete: blocked field access and higher theft exposure.
- Let the player repair through a construct work order and verify access returns.
- Teach the difference between "the gate looks fine" and "the gate is actually secure".
- Keep NAV and storm damage honest and single-posted.
- Guided Farm: `Livestock and security` gate rows with condition and due day, a banner on the affected field or yard, and security warnings that link to the gate.
- Manual: `More tools` > `Infrastructure`, inspect/repair/construct, and a service panel for fields, pastures and yard access.
- AI cockpit: a `Boundary watchlist` with condition, due day, exposure and the model's calls.
- Screens: gate card, access list (`open`, `locked`, `blocked` with reasons), repair sheet, theft warning with `Gate contributed +X%`, receipts and an empty state.
- Feedback: what is restored before repair; failure raises explained exposure; no unexplained theft.
- Controls: inspect, repair, construct, view access, lock/unlock, protect from flood, schedule inspection.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Condition, due day and failed state in one card | yes | partial | no | gate card rows (`security-desk.tsx:246-286`); Manual only through `get_infrastructure_status` (`registry/infrastructure.ts:391-443`) |
| 140-day inspection clock with countdown and overdue | yes | partial | no | `daysUntilDue`/`overdueDays` (`observe-views.ts:2370-2371`), rendered at `security-desk.tsx:239-244,273-280`; tool returns both (`registry/infrastructure.ts:403-404`) |
| Served scope (yard, field, pasture) | yes | partial | no | `servesFieldId` (`observe-views.ts:2373`), copy at `security-desk.tsx:273-278`; only one field id is ever served |
| Access list `open`/`locked`/`blocked` with reasons | partial | no | no | one entry per gate (`observe-views.ts:2377-2385`), badges at `security-desk.tsx:287-325`; `locked` is never produced |
| Site lock state | partial | no | no | `lock` security control matched by site (`observe-views.ts:2360-2365`), badge at `security-desk.tsx:326-331`; not a gate latch |
| Lock/unlock gate action | no | no | no | no lock/unlock entry exists; the security registry offers only control install, patrol, alarm raise/investigate and status (`registry/farm-security.ts:18-139`) |
| Worker or machine allow-list | no | no | no | no allow-list state exists in the gate projection (`observe.ts:2778-2797`) |
| Failed gate blocks field access | partial | partial | no | pasture assignment is blocked (`housing.ts:594-600`), but `infrastructureFieldGate` ignores gates (`infrastructure-service.ts:319-344`) and `infrastructureBlocksField` only reads drainage kinds (`infrastructure-assets.ts:1249-1259`) |
| Inspect, repair, construct actions | partial | partial | partial | specialist actions in the desk's quick actions and tool index (`security-desk.tsx:392-403,451-462`, `action-catalog.ts:1404-1419`); tools at `registry/infrastructure.ts:234-386` |
| Repair preview: cost, condition after, access restored | partial | partial | no | repair returns `costCents` after the fact (`registry/infrastructure.ts:368-377`); generic action preview exists (`GameScreen.tsx:583-586`, `PlayScreen.tsx:828`) but never previews the access list flipping |
| Failed gate raises theft exposure, explained | partial | partial | no | perimeter line shows exposure and `gate contributed +X%` (`security-desk.tsx:337-349`) from `theftUpliftForKind` (`farm-security.ts:86-93`); Manual through `get_security_status` (`farm-security.ts:526-575`) |
| Theft receipt itemizes the gate's contribution | no | no | no | one memo line, `Theft loss: <event id>` (`transfers-night.ts:210-221`); the factors are multiplied but not itemized (`farm-security.ts:520`) |
| Night gate warning or open-at-night state | no | no | no | no gate-open state exists; security alerts cover alarms and failed perimeter only (`farm-security.ts:579-615`) |
| Inspection, failure, repair and NAV receipts | partial | partial | partial | notices `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` with enabling tool (`infrastructure-assets.ts:3340-3375`), ledger memo `Infrastructure repair <id>` (`infrastructure-assets.ts:1021-1040`), notice-to-tool map (`observe-alerts.ts:3809,3849`) |
| Empty state teaching what a gate is | yes | no | no | `security-desk.tsx:214-217` |
| Boundary watchlist with the model's calls | no | no | partial | AI cockpit is a job log and timeline (`AIScreen.tsx:69-1014`); only tool names appear in the trace (`decision-trace-panel.tsx:109-158`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- No gate action exists anywhere: the card is read-only (`security-desk.tsx:246-332`) and the only remedies are specialist tools that may not survive the 12-item quick-action cap (`security-desk.tsx:392-403`) or the 200-item tool-index slice (`tool-index-dialog.tsx:26-40`).
- The access list is one row per gate, always `open` or `blocked` (`observe-views.ts:2377-2385`); there is no per-entry state, no `locked`, no reason variety and no allow-list, so the prompt's `locked` state has no producer.
- The new tests cover healthy, failed, unscoped, lock-installed and bounded rows (`gate-access-projection.test.ts:62-149`) plus the Elysia desk slice (`gate-desk.test.ts:29-52`), but no test can cover a `locked` entry or a lock action because neither exists.
- The card's `passable` badge (`security-desk.tsx:250-258`) only tracks `failed`, while theft uplift tracks condition (`farm-security.ts:86-93`); a 30% gate reads passable and still raises exposure.
- A failed gate contributes at most +6% exposure, not the +20% the component test uses as a fixture: `0.2 * (1 - 0.7)` from the kind floor (`farm-security.ts:78`, `infrastructure-service.ts:161-169`), rounded at `observe-views.ts:2391`; `security-desk.test.ts:165-171` never exercises the real ceiling.
- `gateUpliftPct` is kind-wide and worst-case, not per gate: `infrastructureKindFactor` reduces all matching assets with `Math.min` (`infrastructure-service.ts:129-151`), so one card's footnote cannot be attributed to the gate above it.
- The site `lock` control is shown per gate (`security-desk.tsx:326-331`) but priced farm-wide by `theftDeterrenceFactor(state)` in the Night theft path (`transfers-night.ts:211`, `farm-security.ts:487-503`); two gates on one field both read `Locks: installed`.
- The access reason says `pasture assignment is blocked` (`observe-views.ts:2382`), which is true, but the heading `Access list` implies crop field access that the engine does not gate (`infrastructure-assets.ts:1249-1259`).
- `daysUntilDue` ignores the year index (`observe-views.ts:2370`) while `overdueDays` honours it (`observe-views.ts:2371`); at a year boundary the two disagree, and the card shows `due day 140` beside `overdue 235 days`.
- The card displays `lastInspectedDay` but drops the published `lastInspectedYearIndex` (`security-desk.tsx:231,281-286` vs `observe-views.ts:2374-2375`), so `day 12` is ambiguous across years.
- No gate deadline: `namedDeadlines` pushes contracts, filings, auctions and machine service (`observe-alerts.ts:520-1040`) but no infrastructure due day, so the 140-day clock never reaches the deadlines tab.
- No gate vocabulary: no `gate` entry in the glossary (`glossary.ts:18`) and no `INFRASTRUCTURE_*` copy in the code table (`language.ts:3-114`), so journal codes fall back to sentence-cased code text (`language.ts:116-122`).
- The prompt's Guided placement (`Buildings & works`, `Livestock and security`) does not exist; the card sits in Office > Security (`office-dialog.tsx:192-197`), and the Water tab's drainage card still excludes gates (`water-desk.tsx:366-373`).
- `assetWatch` gate rows (`observe-views.ts:2135,2312`) remain unrendered anywhere, and the Security tab's record filter (`office-dialog.tsx:361-366`) does not match infrastructure records.
- No theft surface: the warning is a static footnote inside the card, not an inbox item, and the receipt is a bare ledger memo (`transfers-night.ts:210-221`).
- No NAV or storm line names the gate: NAV is a generic condition write-down (`scoring-nav-helpers.ts:35-48`), and the storm cap (`infrastructure-assets.ts:1393-1396`) reaches only the asset condition.

## Proposed UX

- **Gate card with verbs:** keep the current header, gauge, serves and inspected lines (`security-desk.tsx:246-286`), then one primary button chosen from state - `Inspect (2 days overdue)` > `Repair (15,000¢)` > `Lock`/`Unlock` - with secondary `View access` and `Protect from flood`; disabled buttons keep the reason in `title`.
- **Access list v2:** one row per served entry with a word, an icon and a reason, e.g. `Yard - open`, `Field 2 - blocked - gate failed`, `Pasture 1 - locked - night lock`; each blocked row expands to `Fix gate` and `Alternate route`.
- **Repair preview sheet:** asset id, crew and machine, days, `cost 15,000¢`, `condition 34% -> 100%`, `Access: Field 2 blocked -> open`, `Theft exposure 1.06x -> 1.00x`, then confirm; the card's entries flip on the receipt, not optimistically.
- **Lock flow:** `Lock gate` with a one-confirm dialog that states what closes and what does not (no crop blocking today), and an `Unlock` that restores the previous entries.
- **Allow-list (after the model exists):** a bounded list of workers and machines with `Always`, `Day only` and `Never`, each row removable, and a plain sentence that animals are not governed by it.
- **Theft warning:** an inbox row `Theft risk elevated - Gate G-1 raised exposure +6%` with `Fix gate` that opens this card, and a receipt that lists base loss, each deterrence factor, the cap and the final cash.
- **Night warning:** an Inbox item at dusk when a gate is not closed, with `Lock all gates` as one confirmed action, and a card chip `Open at night`.
- **Deadline:** `Gate G-1 inspection due in 2 days` in the deadlines tab with `Inspect` as the enabling tool.
- **Empty state:** keep the teaching line (`security-desk.tsx:214-217`) and add `Register one from More tools > Register infrastructure asset` so the player knows the gate exists as a purchase.
- **Manual:** a gate table in the tool context with columns for served entry, access, condition, due day and exposure, plus the same verbs; the tool forms keep their ids visible.
- **AI cockpit:** a read-only Boundary watchlist row per gate with condition, due day, access, exposure, the model's last call and its code, tied to the run's trace.

## Data and server needs

- Publish per-gate `repairCostCents`, `registeredDay`, `stormDamagePct` and `navCents` in the gate row; today the contract stops at condition, clock, failed, scope, lock and access (`observe.ts:2778-2797`, `observe-views.ts:2366-2386`).
- Model per-gate latch and lock state, and the access state per served entry (`open`, `locked`, `blocked`), then decide whether the site `lock` control feeds it; today lock is a farm security control (`farm-security.ts:37-43`).
- Add catalog and registry actions `gate_lock` and `gate_unlock`, plus a bounded allow-list on the asset; no such entries exist (`registry/farm-security.ts:18-139`).
- Include gates in `infrastructureFieldGate` or explicitly scope the access copy to pasture (`infrastructure-service.ts:319-344`, `housing.ts:594-600`).
- Itemize the theft multiplier on the ledger line: base loss, camera, each control, patrol, exposure, cap and final (`transfers-night.ts:204-221`).
- Push infrastructure due days into `namedDeadlines` with the inspect tool (`observe-alerts.ts:520-1040`).
- Publish the gate's own uplift instead of the kind-wide worst case (`observe-views.ts:2391`, `farm-security.ts:86-93`).
- Keep the desk payload bounded: 24 gate rows (`observe-views.ts:1981`) fit under the 40-item desk array cap (`observation.ts:115,130`), but the card should state `showing 24 of N` when truncated.
- Add the gate code copy to `language.ts` and a glossary term; neither exists (`language.ts:3-114`, `glossary.ts:18`).

## Accessibility

- Gate rows are non-interactive `<li>` elements (`security-desk.tsx:246`) and access entries are plain badges (`security-desk.tsx:304-321`), so there is no keyboard path, no focus target and no focus return; the prompt's keyboard requirement is unmet until rows carry controls.
- `MetricGauge` publishes `aria-valuetext` with value, max and markers (`game-ui.tsx:178-186`), so condition is screen-reader legible; the exposure footnote (`security-desk.tsx:337-349`) has no `aria-live`, so a post-repair change would be silent.
- Access states are words inside `Badge` (`security-desk.tsx:309-319`), not colour alone; the `failed`/`passable` badge is likewise textual (`security-desk.tsx:250-258`).
- Units are mostly present (`34%`, `1.06x`, `+6%`) but days are bare integers without a year (`security-desk.tsx:278-285`); `lastInspectedYearIndex` is available and ignored.
- The card has no motion, so reduced motion is trivially satisfied today; any proposed access flip or gauge fill must keep an instant fallback and must not be the only carrier of meaning.
- The empty state is text only (`security-desk.tsx:214-217`); it should name the way to add a gate, since no shop listing exists and registration is a specialist tool (`registry/infrastructure.ts:136-230`).

## Player mental model and learnability

- **Prerequisites:** the student knows a gate is a perimeter asset, that fields, pastures and the yard are entered through it, and that access can be blocked.
- **Likely misconception:** `Locks: installed` means the gate is locked. It is a site-level security control that reduces theft deterrence farm-wide (`farm-security.ts:37-43,487-503`) and changes no access state (`observe-views.ts:2360-2365`); `passable` likewise means "not failed", not "secure".
- **First success:** register a gate (100,000¢, `infrastructure-service.ts:85-94`), then repair a failed one and watch `blocked` become `open` and the exposure line drop.
- **Teaching order:** what the gate serves, condition and due day, the difference between failed and degraded, the access entries, repair, then theft contribution.
- **Safe practice:** a gate on a field with no animals or crop blocks only pasture assignment today (`housing.ts:594-600`), which is safe but also the source of the trust risk below.

## Usability risks

- **Trust: `passable` beside a rising exposure number** - prevention: name the two axes (`latch: passable`, `theft risk: elevated`) and tie the colour to both; recovery: the exposure line names the gate and links to repair.
- **Trust: `Locks: installed` read as a gate lock** - prevention: label it `Site lock (security upgrade) at F-001` and show its farm-wide effect; recovery: the theft breakdown lists the lock's share.
- **Believing crop field work is blocked** - prevention: rename the list `Pasture and yard access` until the engine gates crops; recovery: the blocked reason names the exact tool (`manage_pasture`) and the alternate route.
- **Not finding the remedy** - prevention: put `Repair gate` on the card and on the failure notice; recovery: the notice's enabling tool opens the prefilled action (`infrastructure-assets.ts:3343-3351`).
- **Year-boundary confusion** - prevention: show `day 140, year 0` and a single countdown computed once; recovery: `overdue` wins over `days until` and explains the origin date.

## Emotional experience and pacing

- **Before:** mild unease - the exposure line hints at risk but no warning names the gate as the cause.
- **During:** purposeful reading of condition, access and locks, but the card offers no verb, so the feeling turns into a dead end rather than a decision.
- **After:** no closure - a repair happens in a separate tool sheet, with no flip, no receipt and no visible exposure change on return.
- **Peak and ending:** the peak should be the access entry flipping to `open` and the exposure number dropping; the ending is the next quiet night, which is currently invisible because no theft receipt and no night gate state exist.
- **Remove:** the feeling of inspecting a display that cannot be acted on.

## Juice and feedback moments

- **Gate repair completes** (level 2, proposed): the access entry flips `blocked -> open`, the gauge fills and `1.06x -> 1.00x` counts down and settles; reduced motion: instant swap with the final value; sound: a latch click, opt-in.
- **Gate contribution in the exposure line** (level 2, proposed): the `+6%` segment highlights while the rest dims, then returns; reduced motion: static underline; sound: none.
- **Overdue inspection** (level 1, partly exists): the `overdue N days` text (`security-desk.tsx:239-244`) earns a warning tone, not a siren; reduced motion: same; sound: none.
- **Empty state** (level 0-1): static teaching copy (`security-desk.tsx:214-217`); no celebration for having no gates.

## Open questions

- Is `passable` the right word when a degraded-but-unfailed gate still raises theft exposure, or should the card split latch and risk?
- Should the site `lock` control be presented as gate latch state or as a separate farm-wide security upgrade, given its deterrence credit is not per gate?
- Should a failed gate block crop field work like a failed entrance, or stay pasture-only plus theft, and which answer teaches the boundary idea better?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain how a gate affects access and theft risk.
- [ ] The gate card shows condition, due day and what it serves.
- [ ] Repair restores access and reduces exposure visibly.
- [ ] Theft losses show the gate's contribution rather than a bare number.
- [ ] NAV reflects condition once and recovers.
- [ ] A rejected action changes nothing.
- [ ] The card never presents a site lock as a gate latch, and never `passable` without the theft state beside it.
- [ ] An overdue gate appears in the deadlines tab with an inspect action.

## Core dependencies (out of scope)

- Access gating from gate condition is engine-owned (`infrastructure-service.ts:180-185,319-344`).
- Per-gate latch, lock and allow-list state must be modelled before the card can show or change it.
- Theft-night loss and its deterrence breakdown must be readable on the receipt (`transfers-night.ts:182-257`).
- Storm damage and NAV pricing come from the engine (`infrastructure-assets.ts:1393-1396`, `scoring-nav-helpers.ts:35-48`).
- The 140-day clock and inspection risk are engine rules (`infrastructure-service.ts:47-76,103-115`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: power & backup card, automation asset cards, nightly log, infrastructure watch, energy site card, rule-bound state.
- **Still open** (this report's own Gaps):
  - No gate action exists anywhere: the card is read-only (`security-desk.tsx:246-332`) and the only remedies are specialist tools that may not survive the 12-item quick-action cap (`security-desk.tsx:392-403`) or the 200-item tool-index slice (`tool-index-dialog.tsx:26-40`). - still open
  - The access list is one row per gate, always `open` or `blocked` (`observe-views.ts:2377-2385`); there is no per-entry state, no `locked`, no reason variety and no allow-list, so the prompt's `locked` state has no producer. - still open
  - The new tests cover healthy, failed, unscoped, lock-installed and bounded rows (`gate-access-projection.test.ts:62-149`) plus the Elysia desk slice (`gate-desk.test.ts:29-52`), but no test can cover a `locked` entry or a lock action because neither exists. - still open
  - The card's `passable` badge (`security-desk.tsx:250-258`) only tracks `failed`, while theft uplift tracks condition (`farm-security.ts:86-93`); a 30% gate reads passable and still raises exposure. - still open
  - A failed gate contributes at most +6% exposure, not the +20% the component test uses as a fixture: `0.2 * (1 - 0.7)` from the kind floor (`farm-security.ts:78`, `infrastructure-service.ts:161-169`), rounded at `observe-views.ts:2391`; `security-desk.test.ts:165-171` never exercises the real ceiling. - still open
  - `gateUpliftPct` is kind-wide and worst-case, not per gate: `infrastructureKindFactor` reduces all matching assets with `Math.min` (`infrastructure-service.ts:129-151`), so one card's footnote cannot be attributed to the gate above it. - still open
  - The site `lock` control is shown per gate (`security-desk.tsx:326-331`) but priced farm-wide by `theftDeterrenceFactor(state)` in the Night theft path (`transfers-night.ts:211`, `farm-security.ts:487-503`); two gates on one field both read `Locks: installed`. - still open
  - The access reason says `pasture assignment is blocked` (`observe-views.ts:2382`), which is true, but the heading `Access list` implies crop field access that the engine does not gate (`infrastructure-assets.ts:1249-1259`). - still open
  - `daysUntilDue` ignores the year index (`observe-views.ts:2370`) while `overdueDays` honours it (`observe-views.ts:2371`); at a year boundary the two disagree, and the card shows `due day 140` beside `overdue 235 days`. - still open
  - The card displays `lastInspectedDay` but drops the published `lastInspectedYearIndex` (`security-desk.tsx:231,281-286` vs `observe-views.ts:2374-2375`), so `day 12` is ambiguous across years. - still open
  - No gate deadline: `namedDeadlines` pushes contracts, filings, auctions and machine service (`observe-alerts.ts:520-1040`) but no infrastructure due day, so the 140-day clock never reaches the deadlines tab. - still open
  - No gate vocabulary: no `gate` entry in the glossary (`glossary.ts:18`) and no `INFRASTRUCTURE_*` copy in the code table (`language.ts:3-114`), so journal codes fall back to sentence-cased code text (`language.ts:116-122`). - still open
  - The prompt's Guided placement (`Buildings & works`, `Livestock and security`) does not exist; the card sits in Office > Security (`office-dialog.tsx:192-197`), and the Water tab's drainage card still excludes gates (`water-desk.tsx:366-373`). - still open
  - `assetWatch` gate rows (`observe-views.ts:2135,2312`) remain unrendered anywhere, and the Security tab's record filter (`office-dialog.tsx:361-366`) does not match infrastructure records. - still open
  - No theft surface: the warning is a static footnote inside the card, not an inbox item, and the receipt is a bare ledger memo (`transfers-night.ts:210-221`). - still open
  - No NAV or storm line names the gate: NAV is a generic condition write-down (`scoring-nav-helpers.ts:35-48`), and the storm cap (`infrastructure-assets.ts:1393-1396`) reaches only the asset condition. - still open
- **Verification:** 2026-12-13 wave audit; spot-checked in source: the Gate access card exists in `security-desk.tsx:446-470`; no gate action verb was found on the card, `daysUntilDue` still ignores the year index (`observe-views.ts:2877`), `lastInspectedYearIndex` is published (`:2882`) but the card was not seen reading it, and `assetWatch` is still projected (`:2804`) with no gate reader found.
