# Gate 4 - Propagating

Prompt `06-sheep` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: parasite build-up, one lame ewe, copper-mineral exposure, predation on one paddock.
- **Engine mutation**: parasite load feeds health penalty and a consequence mortality share in
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; disease spreads via
  `advanceHerdDisease`/`advanceAnimalsSeir`; copper poisoning reaches the whole herd and blocks
  sale; predation kills post death movements that feed the disposal clock.
- **Spread paths**: lamb crop (dam nutrition), neighbouring paddocks (manure/grazing), other
  herds sharing guardians, buyers/processors.
- **Persisted**: parasite, disease, copper, predation events.
- **Observation**: predation risk view, health alerts, sale gate.
- **Recovery**: rest, treat, guardians, controls.
- **Buyer gate**: shared gate.

Result: **PASS**.
