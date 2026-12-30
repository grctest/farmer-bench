# Prompt: biological seed treatments and inoculants (FarmBench individual-entity audit)

Individual-entity audit for `prompts/plan-prompt/input-06-biologicals.md`, entity
`mycorrhizal_inoculant / seed_treatment` (Biologicals, 2,600¢ / 1,500¢ per acre).
Re-derived from current source on 2026-12-29.

## Verdict

**Partially functional** (source-verified).

- **Technical support:** the catalog identity, purchase path, application path and
  the physical-quality yield channel are live and wired end to end. Four defects
  keep the entity short of fully functional: the out-of-window refusal returns an
  unregistered code that the dispatcher turns into `HARNESS_ERROR` (BIO-1); the
  advertised treated-seed/prepaid planting path has no production writer (BIO-10);
  expired amendment records are never pruned and permanently consume the field slot
  cap (BIO-3); and a partial inventory lot is silently ignored in favour of a full
  cash charge (BIO-12).
- **Economics:** not proven viable. Source-derived arithmetic over the published
  crop weights puts the maximum yield uplift of a 120-day mycorrhizal application
  at roughly 1.2–1.4% of harvest yield (corn / soybean), worth less than the
  2,418–2,600¢/acre cost at catalog prices (BIO-4). Runtime economics were not
  probed.

## Recorded probe configuration (not executed)

No dispatcher probe was run: operator authorization was not supplied. Any future
probe should be pinned to the following, which is what this audit describes:

| Field | Value |
|---|---|
| Opening scenario | `crops-only-year` (`src/farmbench/runner/scenario-library.ts#SCENARIOS`) |
| Seed | `scenario-crops-only` |
| Difficulty / observability | `standard` / `full` |
| Horizon | 365 days |
| Opening state | `buildStartingState` (`src/farmbench/engine/scenario.ts`): field `F-001`, 40 ac, cash 10,000,000¢, no amendment inventory |
| Input under test | `mycorrhizal_inoculant` (2,600¢/ac, 120 d) and `seed_treatment` (1,500¢/ac, 60 d) |

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | Current `src/` and `lat.md/` reads and derived arithmetic — used for every claim below |
| `committed-artifact` | Not used (no prior reports were relied on for current status) |
| `runtime-probed` | None |
| `historical` | Used only to carry forward the BIO-1/2/3/4/9 finding ids from the prompt notes |

## Stage results

| Stage | Document | Source-verified result |
|---|---|---|
| 1. Identity and catalog | [stage-01-identity-and-catalog.md](stage-01-identity-and-catalog.md) | Fully functional |
| 2. Purchase and inventory | [stage-02-purchase-and-inventory.md](stage-02-purchase-and-inventory.md) | Fully functional |
| 3. Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | Partially functional (BIO-9, BIO-12, BIO-14) |
| 4. Best and worst use | [stage-04-best-and-worst-use.md](stage-04-best-and-worst-use.md) | Partially functional (BIO-1, BIO-3) |
| 5. Enterprise interaction | [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md) | Partially functional (BIO-4, BIO-10) |
| 6. Observation and alerts | [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) | Partially functional (BIO-13, BIO-15) |
| 7. Failure modes and recovery | [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) | Partially functional (BIO-1, BIO-12, BIO-16) |
| 8. Profit and repeatability | [stage-08-profit-and-repeatability.md](stage-08-profit-and-repeatability.md) | Partially functional (BIO-2, BIO-3, BIO-4) |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-identity-and-catalog.md](stage-01-identity-and-catalog.md)
- [stage-02-purchase-and-inventory.md](stage-02-purchase-and-inventory.md)
- [stage-03-application-mechanics.md](stage-03-application-mechanics.md)
- [stage-04-best-and-worst-use.md](stage-04-best-and-worst-use.md)
- [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md)
- [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md)
- [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md)
- [stage-08-profit-and-repeatability.md](stage-08-profit-and-repeatability.md)

## Method

- Source-first: the loop was re-traced from `TOOL_REGISTRY` through
  `providerVisibleTools` / `exportToolSchemas`, `availableToolsForState`,
  `validateToolArgs` / `normalizeToolArgKeys`, `invokeTool`, handlers, engine
  mutations, the tick, observation, ledger/NAV and invariants.
- No `bun test`, full check chain or live model provider was run, per the prompt.
- One read-only registry introspection (`exportToolSchemas`) was used to confirm
  the provider-visible input schemas; it does not execute a run or a dispatcher
  call and is recorded as `source-verified`.
- No source, tests, catalogs, configuration or `lat.md/` files were modified.
