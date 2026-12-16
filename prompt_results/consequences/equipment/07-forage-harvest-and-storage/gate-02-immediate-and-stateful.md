# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | `manage_forage mow/rake/bale` |
| Engine mutation | `forage.ts#applyForageWorkOrderCompletion` writes the windrow (mowed acres, available yield, quality); `#baleForage` mints a provenance lot plus an ordinary `hay` inventory lot; `advanceForageNight` cures/spoils and resolves lab results |
| Persisted state | windrow status, lot quantity/quality/value, test result, storage capacity |
| Observation | `manage_forage status`, alerts |
| Recovery | re-bale, dry, move storage, test |
| Buyer/disposal gate | blocked-result notices for unsafe bales |
| Ledger/NAV | lot book value; test fee 4,500c |
| Exact source symbol | `forage.ts#baleForage` |
| Evidence class | source-verified |

**Verdict: PASS.**
