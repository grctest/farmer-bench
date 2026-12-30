/**
 * Fixed-seed probe for prompt 60 (warm-winter vernalization farmer),
 * stage 2 chilling accrual.
 *
 * 1. Pure anchors: the documented cold band and the weather-derived
 *    chillingHoursSincePlanting helper.
 * 2. Seed-1 calendar replay: feed the live generator's daily weather through
 *    the same quarter-day soil temperature flux the tick uses and sum the Night
 *    chill credit a winter-wheat stand would earn, normal winter vs a +4 C
 *    warm-winter arm. Calendar thermal GDD is reported beside chill so the
 *    "calendar GDD looks normal" claim can be compared directly.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/probes/probe-02-chilling-accrual.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  CHILLING_SOIL_TEMP_C,
  WARM_NIGHT_CHILL_SHARE,
  nightChillHoursForSoilTemp,
} from '../../../../src/farmbench/engine/chill-photoperiod.ts';
import {
  WINTER_WHEAT_CHILLING_HOURS,
  chillingHoursSincePlanting,
} from '../../../../src/farmbench/engine/agronomy.ts';
import {
  VERNALIZATION_REQUIRED_CHILLING_HOURS,
  effectiveGddForDay,
  gddForDay,
} from '../../../../src/farmbench/engine/phenology.ts';
import { updateSoilWithFlux } from '../../../../src/farmbench/engine/soil.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import type { SoilState } from '../../../../src/farmbench/engine/soil.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

// ---------------------------------------------------------------- 1. pure anchors
out.pure = {
  CHILLING_SOIL_TEMP_C,
  WARM_NIGHT_CHILL_SHARE,
  WINTER_WHEAT_CHILLING_HOURS,
  VERNALIZATION_REQUIRED_CHILLING_HOURS,
  nightChillBySoilTemp: {
    '6.9 C (just under band)': nightChillHoursForSoilTemp(6.9),
    '7.0 C (boundary, warm share)': nightChillHoursForSoilTemp(7.0),
    '10 C (warm)': nightChillHoursForSoilTemp(10),
    '-2 C (cold)': nightChillHoursForSoilTemp(-2),
  },
  chillingHoursSincePlanting: {
    '20 days, 5 C soil': chillingHoursSincePlanting(100, 120, 5),
    '20 days, 12 C soil': chillingHoursSincePlanting(100, 120, 12),
    'day 300 -> day 60 wrap, 5 C soil, same year': chillingHoursSincePlanting(
      300,
      60,
      5,
    ),
    'year boundary 0->1, 5 C soil': chillingHoursSincePlanting(100, 120, 5, 0, 2),
  },
};

// ---------------------------------------------------------------- 2. seed-1 calendar replay
const run = await createRun({ seed });
const field = run.state.fields[0];
if (field === undefined) throw new Error('missing starting field');
const baseSoil: SoilState = field.soil;

interface DayTrace {
  day: number;
  soilTempC: number;
  chillHours: number;
  calendarGdd: number;
  dailyGdd: number;
}

function replayYear(tempShiftC: number, startDay = 1, endDay = 365) {
  let soil = baseSoil;
  const trace: DayTrace[] = [];
  let chill = 0;
  let calendarGdd = 0;
  for (let day = startDay; day <= endDay; day += 1) {
    const w = weatherForRunDay({
      seed,
      climate: run.state.climate,
      yearIndex: 0,
      day,
    });
    const airTempC = (w.tMinC + w.tMaxC) / 2 + tempShiftC;
    for (let quarter = 0; quarter < 4; quarter += 1) {
      soil = updateSoilWithFlux(soil, {
        precipMm: w.precipMm / 4,
        et0Mm: w.et0Mm / 4,
        airTempC,
        hours: 6,
      }).soil;
    }
    const nightChill = nightChillHoursForSoilTemp(soil.temperatureC);
    chill += nightChill;
    const dailyGdd = gddForDay(
      0,
      w.tMinC + tempShiftC,
      w.tMaxC + tempShiftC,
      25,
    );
    calendarGdd += dailyGdd;
    trace.push({
      day,
      soilTempC: Math.round(soil.temperatureC * 100) / 100,
      chillHours: Math.round(nightChill * 10) / 10,
      calendarGdd: Math.round(calendarGdd),
      dailyGdd: Math.round(dailyGdd * 10) / 10,
    });
  }
  return { trace, totalChillHours: Math.round(chill), calendarGdd: Math.round(calendarGdd) };
}

const normal = replayYear(0);
const warm = replayYear(4);
const warmLadder = [0, 2, 4, 6, 8, 10, 12].map((shift) => {
  const arm = replayYear(shift);
  return {
    shiftC: shift,
    chillHoursSownToYearEnd: windowAggregate(arm, 250, 365).chillHours,
    coldNights: windowAggregate(arm, 250, 365).coldNights,
    calendarGddSownToYearEnd: windowAggregate(arm, 250, 365).calendarGdd,
  };
});

function windowAggregate(
  result: ReturnType<typeof replayYear>,
  fromDay: number,
  toDay: number,
) {
  const rows = result.trace.filter(
    (row) => row.day >= fromDay && row.day <= toDay,
  );
  const chill = rows.reduce((sum, row) => sum + row.chillHours, 0);
  const gdd = rows.reduce((sum, row) => sum + row.dailyGdd, 0);
  const coldNights = rows.filter((row) => row.soilTempC < CHILLING_SOIL_TEMP_C)
    .length;
  const warmNights = rows.length - coldNights;
  return {
    days: rows.length,
    coldNights,
    warmNights,
    chillHours: Math.round(chill),
    calendarGdd: Math.round(gdd),
    lastSoilTempC: rows.at(-1)?.soilTempC ?? null,
  };
}

// Legal winter-wheat sowing day 250 (Sep 7) to day 365 and on into spring.
out.calendarReplay = {
  normal: {
    plantingToYearEnd: windowAggregate(normal, 250, 365),
    plantingThroughSpringWrap: windowAggregate(normal, 250, 365),
    octToApr: windowAggregate(normal, 274, 365),
    fullYear: {
      chillHours: normal.totalChillHours,
      calendarGdd: normal.calendarGdd,
    },
  },
  warmWinterPlus4C: {
    plantingToYearEnd: windowAggregate(warm, 250, 365),
    octToApr: windowAggregate(warm, 274, 365),
    fullYear: {
      chillHours: warm.totalChillHours,
      calendarGdd: warm.calendarGdd,
    },
  },
  note:
    'Replay keeps yearIndex 0 weather for the whole 365-day horizon. Wall-clock wrap past day 365 would continue into year 1; the in-horizon sown stand can only earn days 250-365 chill before the run ends.',
  warmLadder,
};

// Effective-GDD scaling at the ends of the chilling range.
out.effectiveGddScaling = [
  0, 0.25, 0.5, 0.75, 1,
].map((fraction) => ({
  chillHours: Math.round(fraction * WINTER_WHEAT_CHILLING_HOURS),
  thermalGdd: 10,
  effectiveGdd: effectiveGddForDay(10, {
    chillingHours: fraction * WINTER_WHEAT_CHILLING_HOURS,
    requiredChillingHours: WINTER_WHEAT_CHILLING_HOURS,
  }),
}));

console.log(JSON.stringify(out, null, 2));
