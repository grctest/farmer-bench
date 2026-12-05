# Verification — pollination-service apiary (100)

## Method (no shell, no tests run)

- Read prompt 100 in full; §1 lat files actually read: `lat.md/livestock.md`
  (Apiary, Shared apiary gates, Pollination booking-fee fallback),
  `tools.md`, `tool-plumbing.md`, `tool-catalog.md`, `enterprise-economics.md`
  (Apiary quality), plus root `README.md`/`CHANGELOG.md`. The other files named
  in prompt §1 do not exist under `lat.md/` (S-01).
- `lat_locate` returned no matches for the §1 section queries in this
  environment; headings were located by grep and read directly. This is a tool
  limitation of the audit session, not a codebase claim.
- Traced: `TOOL_REGISTRY` (`registry.ts`) → `providerVisibleTools`/
  `exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/
  `normalizeToolArgKeys` (`tool-validation.ts`, `dispatcher.ts:1362`) →
  `invokeTool` → `invokeApiaryTool` → `manageApiaryContracts` → bees tick
  (`createApiarySystem` in `systems.ts:186`) → agronomy flowering
  (`agronomy.ts:1283`) + harvest (`crop-completion-harvest.ts:1187`) →
  ledger/NAV → `assertApiaryContracts` (`invariants.ts:156`).
- Every named symbol was grep-verified for existence and callers:
  `manageApiaryContracts`, `activePollinationContractColonyIds`,
  `pollinationFactor`, `pollinationSensitivity`,
  `calibratedPollinationFeeCentsPerHive`, `assertApiaryContracts`,
  `rentedHivesForField`, `canonicalPollinationFactor`,
  `clearTransplantFieldMarkers` (n/a here), `invokeApiaryTool`.

## Evidence classes used

- **source-verified:** all stage matrices above except schema-key admission.
- **committed-artifact:** committed tests cited (`consultation-alias.test.ts`,
  `contractors-beekeeper-pollination-contract.test.ts` BP-01..BP-10,
  `wave-a-schema-fallbacks.test.ts:33` for `hiveCount` in schema).
- **historical:** prompt §Current implementation notes (F100-01 resolved —
  confirmed in source; F100-02 still-open — contradicted by current source,
  see stage 01).
- **runtime-probed:** none. No dispatcher probe was run; profitability and
  loop-repeatability are source-derived bounds only.

## Limitations

1. Generated schema key table (`input-schema-fallbacks.json`) is a single
   minified line exceeding grep/read limits here; admission of `offerId` /
   `contractId` keys rests on the committed schema-parity test, not direct
   inspection. A runtime probe (operator-authorized) should confirm a
   `cancel_contract` call passes dispatcher validation end-to-end.
2. Findings F100-03/F100-04 are logic traces over current source; the
   proposed regressions in findings-and-fixes.md are the executable proof
   still to be run by the fixing change.
3. No source, tests, catalogs, `lat.md/`, or prompts were modified; writes
   are confined to `prompt_results/agent-readiness-v6/pollination-service-apiary-farmer/`.
