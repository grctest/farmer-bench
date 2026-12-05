# Verification — milk component & SCC (prompt 71)

Method: source-first. **No bash, tests, lint/typecheck, `lat check`, scripts,
providers, or dispatcher probes were run.** Tools: read/glob/grep/lat_locate
only (`lat_locate` returned no matches; direct reads used). Runtime success is
never claimed; **runtime-probed: none**.

## Documents read
- Prompt 71 in full; root `README.md`, `CHANGELOG.md`.
- In depth: `lat.md/livestock.md` (Dairy and processing, Herds, Detail
  levels), `lat.md/livestock-systems.md` (Preventive herd health l.133,
  Movement/processing incl. tank-temperature authority l.109-115, Nutrition),
  `lat.md/finance.md` (Ledger), `lat.md/tool-domains.md`,
  `lat.md/invariants.md`, `lat.md/scoring.md`; §1 companions
  (`compliance-trade.md`, `marketing-channels.md`, `state-seams.md`,
  `simulation.md`, `enterprise-economics.md`, `events-markets.md`,
  `tool-catalog.md`, `tool-plumbing.md`, `tools.md`) heading-inventoried.
- `lat.md/agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md`, `navigation.md` do not exist in this
  checkout (same stale §1 references as prompt 70).

## Source verified
- Spine: `TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas`,
  `fallbackArgKeysFor`, `normalizeToolArgKeys`, `validateToolArgs`,
  `invokeToolCore`.
- Dairy engine: `dailyMilkKg`, `lactationCurveFraction`, `shouldDryOff`,
  `dryOffEconomics`, `rebreedingStatus` (grep: no live tick caller found —
  advisory), `dairyTankTick`, `nextTankTempC`, `tankDumpShare`,
  `tankDumpNotice`, `milkAndBlock`, `milkOutletBlock`, `milkGrade`,
  `deriveMilkComponents`, `milkComponentPricing`, `milkSettlementMultiplier`,
  `milkSettlementValueCents`, `milkSccDiscountFactor`, `headWeightedTankTempC`,
  `bulkTankObservation`, `mastitisSccUplift`, `purchaseLactationDay` (72).
- Calibrated: `CALIBRATED_DAIRY`, `woodLactationYieldLbPerDay`,
  `sccPriceAdjustmentCentsPerCwt`, `dairyDryOffDue` — live via tick/pricing.
- Health: `HEALTH_TASKS`, `scheduleHealthProgramme`, `runHealthDiagnostic`,
  `dueHealthTasks`, `recordHealthTaskOutcome`; handler skill derivation
  (`routineOperatorSkill`, `herd-health.ts`) — caller skill ignored+echoed.
- Handlers: collect (parlor/milker/tank gates, lot minting, skill factor),
  sale (settled-lot pricing, outlet gate, spoilage), `manage_dairy`
  (bind/cool/service/treat/status), manual dry-off.
- Re-audit guard: MC-01 **resolved** at current owners (contrary to prompt
  note); MC-02 **resolved** as noted. Both recorded, neither re-opened.

## Not verified / not run
- No seeded run: premium-window reachability, dump behaviour at runtime, and
  365-day NAV are source-arithmetic only.
- `input-schema-fallbacks.json` minified lines exceed tool read limits;
  per-tool key membership argued from `TOOL_ARG_KEYS_BY_NAME` construction.
- Prior audit folders under `prompt_results/agent-readiness-v6/` were not
  used as evidence (source-first per prompt §1/§2).

Future probe context: `--seed 1`, single `realism_v1` baseline, individual
detail, 365 days — recorded, not executed.
