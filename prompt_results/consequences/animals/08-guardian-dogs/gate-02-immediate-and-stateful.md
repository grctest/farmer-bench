# Gate 2 - Immediate and stateful

Prompt `08-guardian-dogs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/action**: skip walk, skip feed/water, leave yard unsecured.
- **Engine mutation**: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` stamps the
  walk day and posts the 800-cent chore; `advanceHerdForTick` applies reserve/condition/health;
  `guardianWalkReduction` recomputes efficacy from stamp, head, health and yard.
- **Persisted**: walk year/day, health, care ages, yardSiting water/secure/shelter, head.
- **Observation**: chore alerts, predation risk view.
- **Recovery**: paid walk/care/yard chores.
- **Ledger/NAV**: chore cost; dog herd value; protected-livestock risk.

Result: **PASS**.
