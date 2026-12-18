# Stage 7 — Invisible-domain check

**Question (prompt §3.7):** flag any active domain that is stored in state but
has no validator, no opportunity or no Night effect.

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- No real domain is *fully* invisible. Each appears in `Observation.domains`
  (`observe.ts:4367` via `activeDomains`), each is validated by a hub delegate
  (stage 3), and each has some Night mutation path (stage 5/6).
- `src/farmbench/engine/active-domains.ts#enterpriseCapabilityReport`
  (:123–152) unions active domains with known capability rows, so inactive rows
  are representable; its live caller is the dashboard readiness view
  (`src/_elysia/app/src/sessions/observation.ts:3216`).

## What is broken or missing

Partial invisibility, by domain:

- **manure** — active on a filed MMP (active-domains.ts:25–30), validated and
  Night-ticked, but **no profit opportunity**; a `get_profit_levers` call
  (`tools/registry/profit-levers.ts#get_profit_levers` :28–78) returns nothing
  that acts on the filed MMP or stored manure. Finding **F1**.
- **apiary / bees** — active and validated, with `bees`/`pollination_contract`
  levers, but **no standing automation rule or asset** inside
  `runNightAutomations` (`AUTOMATION_RULE_KINDS` and `AUTOMATION_ASSET_PROFILES`
  have no hive entry). Finding **F2**. `bees` additionally has no capability row
  in `domainCapabilityMap` (active-domains.ts:49–107).
- **aquaculture** — active and validated, `pond` lever exists but only gains
  relevance once ponds exist (`profit-opportunities.ts:875–876`), and there is
  no automation rule/asset. Findings **F2**, **F6**.
- **machinery** — active and validated, but the only lever is `bootstrap_machine`
  (buy another machine), not an operation on the existing fleet
  (`profit-opportunities.ts:244–249, 868–870`). Finding **F6**.
- **farm / bees capability rows** — `domainCapabilityMap` has no row for them,
  and `enterpriseCapabilityReport` fills the gap with
  `present: capability === undefined ? isActive : ...` (active-domains.ts:139–142),
  i.e. reports "present" from activation alone, the opposite of the module's
  stated purpose of distinguishing absent from misconfigured state. Finding
  **F5**. Note: the prior report claimed aquaculture also lacked a row; the
  current source *does* have one (active-domains.ts:87–96) — see **Resolved
  since prior audit** in `findings-and-fixes.md`.
- **Night-effect status** — the agent cannot see whether a Night effect ran:
  `lastAutomationNight` is written (`automation.ts:862–874`) but absent from
  `get_automation_status` and from `Observation`; only the dashboard helper
  `observe-views.ts#projectAutomationView` (:2711–2767) exposes it. Finding
  **F3**.

## Fix pointers

- Populate every active domain's three cells (validator / opportunity / Night
  effect) or publish an explicit, machine-readable exemption per empty cell.
- Add `farm` and `bees` capability rows with concrete evidence and stop
  reporting "present" from activation alone (F5).
- Surface per-domain Night status on the agent surface (F3).
