# Findings and fixes - identity-preserved/malting contract grower

Source-only audit; no runtime probe.

## F25-01 (Medium, narrowed) - `specialtyContractDeadlines` has no caller

- Claim (source-verified): the exported helper `specialtyContractDeadlines` (`src/farmbench/tools/registry/markets-specialty.ts:102`) is referenced nowhere in `src/farmbench`. The earlier deadline gap is resolved because `namedDeadlines` scans signed specialty contracts and surfaces `specialty:delivery:<id>` with `settle_specialty_contract` as the enabling tool.
- Effect: dead code on the tool layer; a future reader may assume two deadline authorities exist. No state or economic consequence today.
- Fix: delete the helper (or route `namedDeadlines` through it) so one deadline authority remains.
- Positive regression: the specialty delivery deadline appears once in the observation with `settle_specialty_contract`.
- Negative regression: with no signed contract, no specialty deadline row is emitted.

No other finding reproduced: identity gates, refuge, cleanout, malting/IP settlement and outlet parity all trace to live state-derived paths.
