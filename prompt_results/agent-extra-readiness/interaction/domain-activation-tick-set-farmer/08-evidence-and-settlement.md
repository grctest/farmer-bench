# Stage 8 — Evidence and settlement

**Question (prompt §3.8):** does a fixed-seed 365-day year produce observable
evidence that domains grow while the tick-system set never changes, or is the
capability check cosmetic?

## What the design says

- `lat.md/tools#Agent tools#Observations` — observations ground the agent;
  advice/forecast numbers are basis-labelled and excluded from settlement.
- `lat.md/state-model#State model#Active domains` — capability reports
  distinguish intentionally absent from misconfigured state; the guard keeps a
  tool from operating on an unpopulated seam.
- `lat.md/validity#Validity#Publication and validity#Authority evidence` —
  reachability (published helper vs live caller) is itself published as advisory
  evidence; an export does not imply settlement authority.
- `lat.md/engine-support#Engine support utilities#Advisories and evidence` —
  advisory reports and evidence rows do not write state or post settlement.

## Source-verified evidence path

**Observable domain growth:** yes. `buildObservation` emits `domains:
activeDomains(state)` and `capabilities: domainCapabilityMap(state)`
(observe.ts:4367-4368) on every agent turn. After `manage_bees establish`
appends to `state.apiary` (registry-livestock-bees.ts:338-352), the next
observation's `domains` includes `apiary` and `bees`; a second activation (a
filed MMP → `manure`, or a pond → `aquaculture`, or more livestock of a new
species) further grows it. The dispatcher commits each mutation and the next
`get_observation` is rebuilt from the new state object
(`cachedObservation` keys on state identity, observe.ts:804-834).

**Observable fixed system set:** yes *in the agent path*. `systems` is
`options.systemNames ?? observedSystemNames(state)` (observe.ts:4369); the
dispatcher always passes `systemNames: session.expectedSystems`
(dispatcher.ts:1545), which was frozen at session creation and never changes.
So a 365-day agent run shows a constant `systems` list while `domains` grows.

**Persistence / proof:** no explicit activation artifact. `activeDomains` is a
pure function of the current state (`active-domains.ts:11-35`); no notice, seam,
or transcript field records "domain X became active at tick T". Snapshots and
`FrameDiff` (`runner/replay-cursor.ts`) can reconstruct the transition by
diffing state, but there is no first-class record. The prior report's F3 is
confirmed in current source.

**Capability check is cosmetic:** yes — see stage 3.
`assertDomainCapabilities` (active-domains.ts:155-163) cannot throw on any
reachable state because `enabled ⊆ present` in every row; `enterpriseAlerts`
(observe-alerts.ts:1841-1853) uses the same dead skip condition, so the
advertised `domain:<name>` high-severity alert for "active domain not configured"
never fires. The helper has live callers (facade.ts:220/280/334/384) but no
observable effect: it is an advisory helper presented as an enforcement gate.
This is the decisive answer to the prompt's closing question — the observable
evidence for domain growth is the state-derived `domains` field, **not** a
working capability check.

**Settlement reality:** the real settlement of an activation is the handler's
ledger/cash/state write (buy_livestock at registry-livestock-sales.ts:2353+,
manage_bees establish at registry-livestock-bees.ts:321-352, buy_machine via
equipment-acquisition.ts:60-74), committed by dispatcher.ts:1618-1641. Those are
genuine state mutations and feed scoring (`scoreFarmRun`, `computeNav`), so the
enlarged domain set does affect NAV through real assets, not through a flag.

## Verdict

- **Works:** observable domain growth and a fixed agent-visible system set across
  the season; real settlement of activations; deterministic replay contracts.
- **Broken:** no persisted activation evidence (Low, F6); capability gate and its
  alert are cosmetic (High, F1); fallback observation can show a varying system
  list (Medium, F4).

**Fix:** persist a once-keyed `DOMAIN_ACTIVATED` notice from the activation
handlers (or from a domain-set diff in the tick), and make capability
`present` checks structurally stricter / independently sourced so the gate and
`enterpriseAlerts` can actually fire.
