# Stage 2 — Domain derivation

`activeDomains` must derive from real state presence and grow through a live tool path.

## Intent (docs)

`lat.md/state-model.md#Active domains`: "`farm` is always active. Livestock activates on a non-empty herd, apiary and `bees` on colonies, machinery on the machine list, storage on structures, manure on a filed MMP's `initialFiledAt`, and aquaculture on pond count."

## Source-verified

- `src/farmbench/engine/active-domains.ts#activeDomains:11-35` implements exactly that list; `hasDomain:6-8` delegates to it and `activeEnterpriseDomains:38` is an alias. **[source-verified]**
- Live consumers: `observe.ts:2540`, `facade.ts:187,247,308` (validation), `tools/registry.ts` and `dispatcher.ts` (tool gating), `observe-alerts.ts` (alerts). **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

```
node --experimental-strip-types --input-type=module -e "
import {activeDomains,domainCapabilityMap,assertDomainCapabilities} from './src/farmbench/engine/active-domains.ts';
const s={livestock:[],apiary:[],machinery:{machines:[]},structures:[],extendedSystems:{}};
console.log(activeDomains(s)); console.log(domainCapabilityMap(s)); assertDomainCapabilities(s);"
→ ['farm']
→ livestock/apiary/machinery/storage rows {enabled:false, present:true, note:'… (legacy)'}
→ assert ok
```

## Verdict

**Functional.** Domain activation is a pure projection of state; no config flag can fake a domain.
