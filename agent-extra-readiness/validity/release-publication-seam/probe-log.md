# Probe log — seed 1

All probes were executed (not fabricated) against a faithful file-by-file copy of `/workspace/farmer-bench/src` and `scripts` at `/home/opencode/fhaudit/fbprobe`, because the workspace 9p mount intermittently returned `EIO`. Node 26 ran the TypeScript sources with `--experimental-strip-types`; a small loader shim mapped `bun:sqlite` to a stub and a preload supplied `Bun.file`/`Bun.Glob` from `node:fs`. These shims only substitute runtime plumbing; all audited logic is the repository's own source.

Reproduction command shape:

```
cd /home/opencode/fhaudit/fbprobe
node --experimental-strip-types --no-warnings \
  --import ./bun-global-preload.mjs --experimental-loader ./bun-shim-loader.mjs \
  probe-full.ts        # P1–P5
node ... probe-season.ts   # P6
node ... probe-release.ts  # R1–R2
node ... scripts/validity-gates.ts --self-check           # S1
node ... scripts/validity-gates.ts /home/opencode/thin-evidence.json  # G1
```

## P1 — orientation (seed-1 dispatcher)

```
SEED1_OBS_OK=true
OBS_KEYS=["activity","alerts","allowExternalLabor","capacity","cashCents","cashFlow","contractor","crewHint","crewHired","date","day","deadlines","domains","fieldCount","fields","finance","herds","marketReport","noticeCount","notices","opportunities","pendingInputs","phase","readiness","reputation","rumours","tax","tick","workOrderCount","workOrderIds","workOrders","yearIndex"]
DAY=1  PHASE=morning
```

## P2 — tool exposure (seed-1 dispatcher)

```
TOOL_COUNT=403
PUBLICATION_TOOLS=["get_financial_report","get_soil_report","release_lien","report_crop_loss","release_beneficials","file_report","file_acreage_report","report_grid_outage","get_welfare_report","assign_report","report_task_blocker"]
publish_season_report => {"ok":false,"code":"UNKNOWN_TOOL"}
release_season         => {"ok":false,"code":"UNKNOWN_TOOL"}
validity_release_report=> {"ok":false,"code":"UNKNOWN_TOOL"}
get_validity_report    => {"ok":false,"code":"UNKNOWN_TOOL"}
```

## P3 — dominance and gate decision

```
DOMINANCE_DEFAULT  = {"strategies":23,"seeds":4,"obviousRiskFreeDominant":false}
DOMINANCE_THIN_2   = {"strategies":23,"seeds":2,"obviousRiskFreeDominant":false}
DOMINANCE_FOUR     = {"strategies":23,"seeds":4,"obviousRiskFreeDominant":false}
RELEASE_THIN_PUBLISHABLE=false
RELEASE_THIN_V7={"id":"V7","name":"Dominance","pass":false,"evidence":"strategies=23; seeds=2; obviousRiskFreeDominant=false"}
RELEASE_FOUR_PUBLISHABLE=true
RELEASE_FOUR_V7={"id":"V7","name":"Dominance","pass":true,"evidence":"strategies=23; seeds=4; obviousRiskFreeDominant=false"}
```
(P3 uses a synthetic all-other-gates-passing `ValidityEvidence` input; the gate function and dominance collector are the repository's real code.)

## P4 — season evidence collector

```
COLLECT_DEFAULT_DOMINANCE={"strategies":23,"seeds":2,"obviousRiskFreeDominant":false}
COLLECT_TWO_DOMINANCE={"strategies":23,"seeds":2,"obviousRiskFreeDominant":false}
COLLECT_DEFAULT_PASS=false
COLLECT_KEYS=["archives","exploits","dominance","pass"]
```
(`pass:false` here is due to the empty archive set; the expression omits V7 seed count.)

## P5 — leaderboard rejection of all-excluded input

```
buildSeasonLeaderboard([excluded]) =>
TypeError/RangeError: Cannot build a ranked leaderboard: every attempt was excluded
```
(The first P5 attempt used an invalid synthetic score and was rejected by result-record schema validation; P6 repeats the report probe with a real season score.)

## P6 — real seed-1 365-day season → report

```
SEASON_KEYS=["seed","completedYears","cropYears","ticks","finalHash","navCents","score","harvestedCropLots",...]
TICKS=1460
SCORE.outcome="completed"
SCORE.opening.total=26586000
SCORE.terminal.total=18909506
SCORE.profitCents=-7676494
SCORE.profitable=false
LEADERBOARD_OK={"basis":"forced"}
REPORT_KEYS=["schemaVersion","seasonId","generatedAt","leaderboard","allAttemptsLeaderboard","modelCosts","failures","noActionPolicy","navAudits","totals"]
WRITTEN_KEYS=[same list]
VALIDITY_FIELDS_IN_REPORT=[]
```

## R1/R2 — release workflow

```
COMMAND_NAMES=["release-metadata","security","types","lint","architecture","catalog","golden","cli-help","smoke"]
COMMAND_LINES=["bun scripts/release-check.ts","bun scripts/check-security.ts","bun run types","bun run lint","bun run arch","bun run catalog","bun test tests/golden","bun run farmbench -- --help","bun run farmbench smoke --seed 1"]
DRY_RUN=true
OK=true
HAS_PUBLISH_STEP=[]
```
(Injected executor returned 0 for each step so no subprocesses were spawned; the command list and dry-run flag are the workflow's real behavior.)

## S1 — validity gates self-check

```
pass: true
release.publishable: false
gate results: V1:false V2:false V3:false V4:false V5:false V6:true V7:true V8:false V9:true
dominance: {"strategies":23,"seeds":4,"obviousRiskFreeDominant":false}
process exit: 0
```

## G1 — validity gates CLI with thin dominance

```
CLI_EXIT=1
publishable: false
V1:true ... V6:true
V7:false strategies=23; seeds=2; obviousRiskFreeDominant=false
V8:true ... V9:true
```
