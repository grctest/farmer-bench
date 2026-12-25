import { isDefined } from 'remeda';
import {
  type FieldHistoryRow,
  type PlantingCalendarWindow,
  plantingWindows,
} from './crop-plan';
import {
  type FieldChoice,
  type HerdChoice,
  type HousingChoice,
  housingHeadroom,
} from './entity-choices';
import type { PlantBackGate } from './pest-plan';
import type { GameActionView } from './types';

// @lat: [[web-client#Web client#Game logic#Crop and animal plans]]
export type PlanTone = 'info' | 'success' | 'warning' | 'danger' | 'muted';

export interface PlanLine {
  readonly label: string;
  readonly value: string;
  readonly tone?: PlanTone;
}

export interface GuidedPlan {
  readonly lines: readonly PlanLine[];
  readonly warnings: readonly string[];
  readonly nextStep?: string;
}

const PLANT = /plant/i;
const HARVEST = /harvest/i;
const TREAT = /treat/i;
const QUARANTINE = /quarantin/i;
const SELL = /sell/i;
const BUY = /buy/i;
const CARE_PROCEDURE =
  /dehorn|castrate|tag-animals|trim-hooves|dental-check|clean-feedlot/;
const REPRO_PROTOCOL = /sync-protocol|embryo-transfer/;

export interface CropPlanOptions {
  /** Crop catalog entry with planting windows and handling bands. */
  readonly crop?: unknown;
  /** Bounded field history for the rotation effect and penalty factor. */
  readonly history?: FieldHistoryRow;
  /** Plant-back gate from the engine's label-gate inputs. */
  readonly plantBack?: PlantBackGate;
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function windowText(window: PlantingCalendarWindow): string {
  return `${MONTHS[window.startMonth - 1] ?? window.startMonth} ${window.startDay} - ${MONTHS[window.endMonth - 1] ?? window.endMonth} ${window.endDay}`;
}

const JAN_MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function janDayText(day: number): string {
  let remaining = Math.max(1, Math.floor(day));
  let month = 0;
  while (month < 11 && remaining > (JAN_MONTH_DAYS[month] ?? 31)) {
    remaining -= JAN_MONTH_DAYS[month] ?? 31;
    month += 1;
  }
  return `${MONTHS[month]} ${remaining}`;
}

export function cropPlan(
  field: FieldChoice | undefined,
  action: GameActionView | undefined,
  options: CropPlanOptions = {},
): GuidedPlan {
  const lines: PlanLine[] = [];
  if (field !== undefined) {
    lines.push({ label: 'Field', value: field.id });
    lines.push({ label: 'Acres', value: String(field.acres) });
    if (field.crop !== undefined) {
      lines.push({ label: 'Crop', value: field.crop });
    }
    if (field.stage !== undefined) {
      lines.push({ label: 'Stage', value: field.stage });
    }
    if (field.soilTemperatureC !== undefined) {
      const gate = field.minSoilTempC;
      const tooCold = gate !== undefined && field.soilTemperatureC < gate;
      lines.push({
        label: 'Soil temp',
        value: `${field.soilTemperatureC} °C${
          gate === undefined
            ? ' · seedbed gate not published'
            : ` · seedbed gate ${gate} °C`
        }`,
        tone: gate === undefined ? 'muted' : tooCold ? 'warning' : 'info',
      });
    }
    if (field.soilWaterMm !== undefined) {
      lines.push({ label: 'Soil water', value: `${field.soilWaterMm} mm` });
    }
    if (field.gddFraction !== undefined) {
      lines.push({
        label: 'Season progress',
        value: `${Math.round(field.gddFraction * 100)}%`,
      });
    }
    if (field.trafficable === false) {
      lines.push({ label: 'Trafficable', value: 'no', tone: 'danger' });
    }
  }
  if (action !== undefined) {
    lines.push({ label: 'Operation', value: action.label });
  }

  const cropWindows =
    options.crop === undefined ? {} : plantingWindows(options.crop);
  const plantingNow =
    action !== undefined &&
    PLANT.test(`${action.id} ${action.toolName} ${action.label}`);
  if (plantingNow) {
    const window = cropWindows.window;
    if (window !== undefined) {
      lines.push({
        label: 'Planting window',
        value: windowText(window),
        tone: 'info',
      });
    }
    if (cropWindows.optimal !== undefined) {
      lines.push({
        label: 'Optimum window',
        value: windowText(cropWindows.optimal),
        tone: 'info',
      });
    }
    // The final insurance day comes from the engine's RMA profiles; say so
    // rather than invent a date when the field view does not carry one.
    lines.push({
      label: 'Insurance deadline',
      value:
        field?.finalPlantingDay === undefined
          ? 'not published to this view'
          : `day ${field.finalPlantingDay} (${janDayText(field.finalPlantingDay)})`,
      tone: field?.finalPlantingDay === undefined ? 'muted' : 'info',
    });
    if (field?.soilTemperatureC !== undefined) {
      const gate = field.minSoilTempC;
      const spring = window === undefined || window.startMonth <= 6;
      if (gate === undefined) {
        lines.push({
          label: 'Soil temp gauge',
          value: `${field.soilTemperatureC} °C · seedbed gate not published to this view`,
          tone: 'muted',
        });
      } else if (spring) {
        const open = field.plantingGateOpen ?? field.soilTemperatureC >= gate;
        lines.push({
          label: 'Soil temp gauge',
          value: `${field.soilTemperatureC} °C of ${gate} °C · ${open ? 'gate open' : 'too cold'}`,
          tone: open ? 'success' : 'warning',
        });
      } else {
        lines.push({
          label: 'Soil temp gauge',
          value: `${field.soilTemperatureC} °C · fall-planted crop; the spring seedbed gate does not apply`,
          tone: 'info',
        });
      }
    }
    lines.push({
      label: 'Varieties',
      value: 'ranked list returns with the plant form',
      tone: 'muted',
    });
    lines.push({
      label: 'Seed cost',
      value: 'settled quote on the plant form',
      tone: 'muted',
    });
    const rotation = options.history?.rotation;
    if (rotation !== undefined) {
      lines.push({
        label: 'Rotation effect',
        value: [
          rotation.accepted
            ? 'accepted'
            : rotation.rejected
              ? 'rejected'
              : 'penalised',
          rotation.penaltyFactor === undefined
            ? undefined
            : `×${rotation.penaltyFactor.toFixed(2)}`,
          rotation.reasons[0],
        ]
          .filter(isDefined)
          .join(' · '),
        tone: rotation.rejected
          ? 'danger'
          : rotation.penaltyFactor !== undefined && rotation.penaltyFactor < 1
            ? 'warning'
            : 'success',
      });
    }
    if (options.plantBack !== undefined) {
      lines.push({
        label: 'Plant-back',
        value: options.plantBack.text,
        tone: options.plantBack.open === false ? 'warning' : 'info',
      });
    }
  }

  const warnings: string[] = [];
  if (field !== undefined && action !== undefined) {
    const tool = action.toolName;
    if (PLANT.test(tool) && field.crop !== undefined) {
      warnings.push(
        `${field.id} already carries ${field.crop}; terminate it first.`,
      );
    }
    if (HARVEST.test(tool) && field.crop === undefined) {
      warnings.push('Nothing is growing to harvest.');
    }
    if (/(spray|fertil)/i.test(tool) && field.crop === undefined) {
      warnings.push('Nothing is growing to treat.');
    }
    if (/(plant|till)/i.test(tool) && field.trafficable === false) {
      warnings.push('Ground is not trafficable; wait for drier conditions.');
    }
    if (
      PLANT.test(tool) &&
      field.soilTemperatureC !== undefined &&
      field.minSoilTempC !== undefined &&
      field.soilTemperatureC < field.minSoilTempC &&
      (cropWindows.window === undefined || cropWindows.window.startMonth <= 6)
    ) {
      warnings.push(
        `Soil is ${field.soilTemperatureC} °C, below the ${field.minSoilTempC} °C seedbed gate.`,
      );
    }
  }

  const nextStep =
    field === undefined
      ? undefined
      : field.crop === undefined
        ? 'Till the seedbed, then plant.'
        : /mature|ready|harvest/i.test(field.stage ?? '')
          ? 'Harvest, then store or sell.'
          : 'Scout, fertilize or spray as needed.';
  return {
    lines,
    warnings,
    ...(nextStep === undefined ? {} : { nextStep }),
  };
}

export function animalPlan(
  herd: HerdChoice | undefined,
  action: GameActionView | undefined,
  housings: readonly HousingChoice[],
): GuidedPlan {
  const lines: PlanLine[] = [];
  if (herd !== undefined) {
    lines.push({ label: 'Herd', value: herd.id });
    if (herd.species !== undefined) {
      lines.push({ label: 'Species', value: herd.species });
    }
    if (herd.head !== undefined) {
      lines.push({ label: 'Head', value: String(herd.head) });
    }
    if (herd.healthPct !== undefined) {
      lines.push({
        label: 'Health',
        value: `${herd.healthPct}%`,
        tone:
          herd.healthPct < 60
            ? 'danger'
            : herd.healthPct < 80
              ? 'warning'
              : 'success',
      });
    }
    if (herd.feedReserveKg !== undefined) {
      lines.push({ label: 'Feed reserve', value: `${herd.feedReserveKg} kg` });
    }
    if (herd.waterReserveL !== undefined) {
      lines.push({ label: 'Water reserve', value: `${herd.waterReserveL} L` });
    }
    if (herd.withdrawalDays !== undefined) {
      lines.push({
        label: 'Withdrawal',
        value: `${herd.withdrawalDays} day(s)`,
        tone: 'warning',
      });
    }
    const room = housingHeadroom(herd, housings);
    if (room.capacity !== undefined) {
      lines.push({
        label: 'Housing',
        value: `${room.used ?? 0}/${room.capacity} head · ${room.free} free`,
        tone: (room.free ?? 0) <= 0 ? 'danger' : 'info',
      });
    }
    if (herd.flags.length > 0) {
      lines.push({
        label: 'Flags',
        value: herd.flags.join(', '),
        tone: herd.flags.some((flag) => /quarantined|sick/.test(flag))
          ? 'warning'
          : 'info',
      });
    }
  }
  if (action !== undefined) {
    lines.push({ label: 'Operation', value: action.label });
  }

  const warnings: string[] = [];
  if (action !== undefined) {
    const id = `${action.id} ${action.toolName}`;
    if (TREAT.test(id)) {
      warnings.push('Treatment starts a withdrawal window that blocks sales.');
    }
    if (QUARANTINE.test(id)) {
      warnings.push(
        'Quarantine blocks every sale outlet until the window passes.',
      );
    }
    if (SELL.test(id)) {
      warnings.push('Check withdrawal clocks and the sale quote first.');
    }
    if (BUY.test(id)) {
      warnings.push('The purchase reserves three days of feed and water.');
    }
    if (CARE_PROCEDURE.test(id)) {
      warnings.push(
        'A skilled operator is required; the engine refuses below the minimum skill (SKILL_TOO_LOW) and may record a complication.',
      );
    }
    if (REPRO_PROTOCOL.test(id)) {
      warnings.push(
        'The protocol is paid up front and resolves on the next Night; keep the herd available.',
      );
    }
  }
  if (herd?.healthPct !== undefined && herd.healthPct < 60) {
    warnings.push('Health is low; treat or cull before it spreads.');
  }
  if (herd?.heatDanger === true) {
    warnings.push('Heat danger: shade, water and avoid hauling.');
  }
  if (herd?.coldDanger === true) {
    warnings.push('Cold danger: check shelter, bedding and unfrozen water.');
  }

  const nextStep =
    herd === undefined
      ? undefined
      : (herd.withdrawalDays ?? 0) > 0
        ? 'Wait out the withdrawal before selling.'
        : (herd.healthPct ?? 100) < 60
          ? 'Treat, then recheck health.'
          : 'Feed, water and check the herd each morning.';
  return {
    lines,
    warnings,
    ...(nextStep === undefined ? {} : { nextStep }),
  };
}
