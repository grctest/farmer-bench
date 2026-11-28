# Fixed-seed probe log — soil-lab-latency

Executed this session with `--seed 1` through `createRun`/`createSession`/`invokeTool` (Node 26 type-stripping harness).

```
soil_test({field_id})                                   -> ok=true, warnings=[], uncertaintyMultiplier=1, appliedNitrateCreditKgHa=0
soil_test({field_id, samplingConditions:{waterFilledPoreSpace:0.97}})
                                                        -> ok=true, warnings=[cause=waterlogging, invalidated=nitrateNitrogenPpm], uncertaintyMultiplier=2
get_corn_mrtn_n_rate_band({field_id, previousCropId:'soybean'})
                                                        -> ok=true, nitrateCredit.available=false (test still pending)
get_soil_report({field_id})                             -> no completed test at submit; credit shown only after availability
```

Dispatcher hub probe (corrupted cash = ledger cash + 1) is logged in the fail-fast folder.
