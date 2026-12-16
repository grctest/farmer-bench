# Gate 3 - Progressive and bounded

Prompt `08-guardian-dogs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: stale walk, low health, bad yard, repeated handling.
- **Engine mutation**: `guardianWalkReduction` freshness falls linearly to zero over 30 days,
  health factor ramps 40%..70%, yard fails closed; predation probability is capped at 0.2
  (`src/farmbench/engine/predation.ts#predationRisk`); bite probability clamped to `[0, 0.05]` and
  liability capped at `GUARDIAN_DOG_LIABILITY_CAP_CENTS` 250,000.
- **Persisted**: walk stamp, yard flags, predation events, liability entries.
- **Observation**: risk band (medium 1%, high 2%), bite liability readout.
- **Recovery**: walk, repair yard, water yard, rest.
- **Ledger/NAV**: paid chores, liability cash, predation value loss.

Result: **PASS**.
