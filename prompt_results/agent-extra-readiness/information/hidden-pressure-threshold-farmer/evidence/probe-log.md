# Fixed-seed probe log — hidden-pressure-threshold

```
seed=1, field with corn stand at day 1:
  wildlifePressure  -> {deer:0, goose:0, crow:0, vole:0.13, rabbit:0}
  wildlifeObservation -> {deer:0, goose:0.19, crow:0.23, vole:0.21, rabbit:0}   (no raw-draw leak)
  installWildlifeControl(deer_fence) default
      -> ok=true, controlId=WC-001, netBenefitCentsPerAcre=-5200,
         economicPayback=false, economicPaybackAdvisoryOnly=true
  installWildlifeControl(deer_fence, {requireEconomicPayback:true})
      -> ok=false, code=BELOW_ECONOMIC_THRESHOLD
```
