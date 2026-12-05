# 113 — Verification (no runtime re-probe)

## Hard-limit compliance

- No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers.
- Tools used: read/glob/grep/`lat_locate` only; writes only under
  `prompt_results/agent-readiness-v6/incident-command-responder-farmer/`.
- Runtime **NOT re-probed**; no dispatcher/tick success claimed.
- `lat_locate` returned no matches for the §1 focus headings; direct reads used.

## §1 design docs read

- `README.md`, `CHANGELOG.md` — full.
- `lat.md/events-markets.md` (Events `:27-31`, breadth `:41-47`),
  `lat.md/runner-scripts.md` (Emergency response playbooks `:67-73` — note its
  "charge cannot repeat" sentence is stale vs current ≤4-night code),
  `lat.md/environmental-systems.md` (searched for worker-safety/incident seams),
  `lat.md/finance.md` + `lat.md/finance-night.md` (Night settlement/order),
  `lat.md/community-welfare.md`, `lat.md/marketing-channels.md`,
  `lat.md/crop-operations.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
  `lat.md/tools.md`, `lat.md/compliance-trade.md`.
- §1-named `agent-readiness.md`/`remediation-state.md`/
  `code-quality-improvements.md`/`navigation.md` absent from `lat.md/` direct
  listing. Remaining direct `lat.md/*.md` files not all read line-by-line.

## Symbol existence + caller grep (source-verified)

| Symbol | Defined | Live callers |
|---|---|---|
| `INCIDENT_PLAYBOOKS` | `emergency-response.ts:36` | `openIncident:364`, `respondToIncident:438`, Night `:580,668`, `non-crop-insurance.ts:613`, observation `observe-views.ts:1630` |
| `respondToIncident` | `:425` | registry `emergency-response.ts:57` |
| `incidentContainmentRate` | `:682` | registry `:113` (`get_incident_status`) |
| `scoreEventResponse` | `events.ts:1376` | registry `:75` only |
| `emergencyResponseToolEntries` | registry `:19` | `TOOL_REGISTRY` assembly (`registry.ts:584`) |
| `MAX_UNMITIGATED_LOSSES` / `REPLANT_SEED_UNITS` | `:162,164` | Night cap `:596,637`; replant effect `:205,237` |
| `activeHazardCount` | `events.ts:1395` | events tick `:909`, registry `events.ts:210` |
| `advanceIncidentsNight` | `:557` | `labor-system.ts:829` (`runNightDomainPasses`) |
| `computeNav` (prompt §4 lead) | `scoring.ts:782` — **not** in `tools/registry/events.ts` | finance/observability tools |

Wiring verified in source: `createStandardSystems` adds the event system
(`systems.ts:160-162`); finance Night composer does **not** carry incidents —
losses post in the labour Night passes (`labor-system.ts:829`), a caller the
prompt's "Night" trace must not miss. Dispatcher: validate
(`dispatcher.ts:1362`), post-handler invariants incl. `assertIncidentState`
unique-id/cap checks (`dispatcher.ts:1673-1690`, `invariants-extra.ts:1842-1863`).

## Source-derived arithmetic

- Full-response totals: barn_fire 7,500c, flood 9,000c, escape 3,400c, spill
  7,000c, outage 3,200c, hail 3,600c, wind 3,700c, replant 6,000c (stage 2 table).
- Ignored worst case before cap: `4 × lossPerDay × compound(≤2)`; at
  containment fraction f the per-night loss is `lossPerDay×(1−0.75f)×compound`.
- First loss night at `elapsed = deadlineDays+1` whole days (stage 4).

## Not verified / limits

- No event was rolled and no incident opened at runtime; catalogue event
  probabilities/durations in `events-markets.md:31` were treated as design
  claims, not re-derived from the catalogue JSON (catalogs out of write scope,
  and reading them was not needed for the five stages).
- Whether a 365-day seed-7919 run actually reaches 12 incidents is **not**
  claimed — INC-01 is a structural lifetime-cap proof, labelled as such.
- Insurance evidence formula (`non-crop-insurance.ts:605-632`) traced as a
  reader only; claim settlement itself is out of this persona's scope.
