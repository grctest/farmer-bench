# Gate 4 - Propagating

Prompt `09-honey-bees` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: mite-heavy colony near others, spray drift, colony loss under contract.
- **Engine mutation**: mite load spreads pressure to nearby colonies (shared apiary health checks),
  drift exposure (`beeDriftExposureFactor`), bloom spray evidence (`contractBloomSpray` derived
  from persisted spray work orders).
- **Spread paths**: nearby colonies, pollination crops, neighbour beekeepers, honey buyers, spray
  work orders, shared labour.
- **Persisted**: mite, taint, contract status, booking deposit markers.
- **Observation**: apiary alerts, contract notices (`APIARY_CONTRACT_CANCELLED`, `APIARY_WINTER_LOSS`).
- **Recovery**: treat, reposition, cancel/settle contracts.
- **Buyer gate**: honey grade/buyer standing.

Result: **PASS**.
