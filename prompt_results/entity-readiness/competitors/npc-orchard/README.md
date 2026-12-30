# NPC orchard (competitor entity) — individual-entity audit

Static audit report for `prompts/plan-prompt/competitor-02-npc-orchard.md`. Re-derived from current source on 2026-12-28.

## Overall verdict

**Partially functional** — source-only verification; no fixed-seed dispatcher replay was authorised or run.

- **Technical support:** Partially functional. The `npc-orchard` catalog row, seeded opening, tick system, shared contractor/elevator gates, and non-official relative-NAV report are all source-wired. Several consequences are incomplete or inconsistent: shared market pressure is advisory only, one public contractor-capacity surface omits NPC occupancy, and the relative-NAV occupancy adjustment is unreachable through the live `get_competitors` path.
- **Economic result:** Partially realised and not runtime-probed. `npc-orchard`'s 180 acres and 20% contractor share do reduce the farm's contractor and shared-elevator allowances through deterministic source paths, but the orchard does not move realised grain basis or settlement prices. No seed-specific profitability or NAV claim is made.

## Evidence configuration

Any future fixed-seed replay should use the following recorded configuration:

| Knob | Value |
|---|---|
| Seed | `orchard-audit-2026` |
| Ruleset | `realism_v1` |
| Opening scenario | `createRun({ seed: 'orchard-audit-2026' })` using the loaded catalog and default real opening state |
| Horizon | 365 crop days / 1,460 ticks |
| Runtime probe | Not run (no explicit operator authorisation) |

All material claims below are **source-verified** unless explicitly labelled otherwise. No committed artifact, runtime probe, or historical result is used as proof of today's behaviour. A scripted competitor must not read private farm state; `competitorOpeningEconomics` reads only the competitor definition and the shared seed. The later arena tick reads the shared public market close and mirrors farm delivery reservations into the shared slot projection, not private farm input or output decisions.

## Stage results

| Stage | Result | Technical support | Economic relevance |
|---|---|---|---|
| [1. Catalog identity](stage-01-catalog-identity.md) | Partially functional | Row/schema/reference validation and one registration are live | Starting parcel acres are not reconciled to the 180 acres; the annual return band is not provider-visible |
| [2. Seeded opening](stage-02-seeded-opening.md) | Partially functional | Seed-derived NAV, cash and standing are deterministic and isolated | No opening debt field exists despite the staged contract naming cash, debt and NAV |
| [3. Tick advancement](stage-03-tick-advancement.md) | Partially functional | System runs every tick and advances once per completed day without duplicate bookings | Booked units remain a static roster projection; market pressure is not persisted or applied |
| [4. Shared arena](stage-04-shared-arena.md) | Partially functional | Contractor and elevator booking gates consume the NPC arena | Market basis is report-only; one public contractor readout and the per-owner slot split are inconsistent |
| [5. Reporting](stage-05-reporting.md) | Partially functional | Relative rows are separate from the official leaderboard | The relative-NAV occupancy adjustment is not applied on the live path |

## Findings at a glance

| Id | Severity | Finding |
|---|---|---|
| NO-09 | High | NPC shared-market pressure is a read-only projection and never changes realised basis or settlement |
| NO-10 | High | `get_shared_market` emits conflicting contractor capacity rows that disagree on NPC occupancy |
| NO-11 | Medium | Relative NAV ranking receives an arena without `elevatorSlots`, so its NPC occupancy NAV adjustment is dead |
| NO-12 | Medium | Per-owner elevator bookings exceed the pooled slot booking because declared shares are not rescaled |
| NO-13 | Medium | Daily slot refresh and one haul path mirror non-elevator deliveries into the shared elevator reservations |
| NO-14 | Low | `npc-orchard` publishes 180 acres while its only starting parcel is the 160-acre `hill_quarter_160` |
| NO-15 | Low | The annual NPC NAV return band is registered but not exposed through the competitor tool |
| NO-16 | Low | Competitor opening economics has no debt field |
| NO-17 | Low | `scoreFarmRun` applies one basis's NPC capacity adjustment to both holding and forced terminal marks |

## Report contents

- [verification.md](verification.md) — symbol matrix, source inventory, arithmetic checks and verification limits
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regression scenarios
- [stage-01-catalog-identity.md](stage-01-catalog-identity.md)
- [stage-02-seeded-opening.md](stage-02-seeded-opening.md)
- [stage-03-tick-advancement.md](stage-03-tick-advancement.md)
- [stage-04-shared-arena.md](stage-04-shared-arena.md)
- [stage-05-reporting.md](stage-05-reporting.md)

## Method

- Read the required design docs under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`.
- Followed `TOOL_REGISTRY` and run-open wiring through `createRun`, `createSession`, `createCompetitorSystem`, `advanceCompetitorArenaState`, shared-capacity helpers, observation and reporting.
- Checked source callers with static search; no `bun test`, full check chain, live model provider, or fixed-seed dispatcher probe was run.
- Did not modify source, tests, catalogs, configuration or `lat.md/`.

