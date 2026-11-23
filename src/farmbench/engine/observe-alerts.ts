import {
  calendarDateFromRunDay,
  DAYS_PER_CROP_YEAR,
  daylightHoursForRunDay,
  seasonForRunDay,
  weekdayForRunDay,
} from '../core/calendar.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import { domainCapabilityMap } from './active-domains.ts';
import { fishPondStatus } from './animal-enterprises.ts';
import { clockAtTick, type Phase } from './clock.ts';
import { complianceFiledDay } from './compliance.ts';
import { COMPLIANCE_FILING_REQUIREMENTS } from './compliance-system.ts';
import { shouldDryOff, tankDumpNotice } from './dairy-operations.ts';
import { upcomingObligationItems } from './finance/obligations-night.ts';
import { buildFinancialReport } from './financial-report.ts';
import { coverTerminationReady } from './intercropping.ts';
import { LABOUR_FILING_REQUIREMENTS } from './labour-compliance.ts';
import { BREEDING_WINDOWS } from './livestock-breeding.ts';
import { assessColdWetNewborn } from './livestock-ration.ts';
import {
  decodeNonCropPolicy,
  nonCropReEnrolledDay,
  policyActive,
} from './non-crop-insurance.ts';
import type {
  AlertObservation,
  DateObservation,
  DayEventObservation,
  DayResultObservation,
  DeadlineObservation,
  DueYesterdayObservation,
  HarvestYesterdayObservation,
  NoticeObservation,
  ObservationDelta,
  RecordChanges,
} from './observe.ts';
import {
  PERENNIAL_PROFILES,
  perennialBlockValueCents,
} from './perennial-blocks.ts';
import { SAFETY_INSPECTION_INTERVAL_DAYS } from './safety.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import { waterFilledPoreSpace } from './soil.ts';
import type {
  FarmState,
  ObligationState,
  ScheduledItemState,
} from './state/types.ts';
import { stateDerivedTaxPosition } from './tax.ts';
import type { ValueAddedState } from './value-added-processing.ts';
import { winterisationStatus } from './water-rights.ts';
import type { dailyWeather } from './weather.ts';
import { ownerRecoveryGuidance } from './wellbeing-system.ts';

/** Horizon (days) used when surfacing named deadlines in observations. */
export const NAMED_DEADLINE_HORIZON_DAYS = 60;

export function resolveDate(
  yearIndex: number,
  runDay: number,
  phase: Phase,
): DateObservation {
  const calendar = calendarDateFromRunDay(runDay);
  return {
    yearIndex,
    runDay,
    month: calendar.month,
    calendarDay: calendar.day,
    iso: `${2026 + yearIndex}-${String(calendar.month).padStart(2, '0')}-${String(
      calendar.day,
    ).padStart(2, '0')}`,
    weekday: weekdayForRunDay(runDay, yearIndex),
    season: seasonForRunDay(runDay),
    phase,
    daylightHours: Math.round(daylightHoursForRunDay(runDay) * 10) / 10,
  };
}

/** Resolves an obligation into a payable deadline observation. */
export function obligationDeadline(
  obligation: ObligationState,
  yearIndex: number,
  day: number,
): DeadlineObservation {
  return {
    id: `obligation:${obligation.id}`,
    kind: obligation.kind,
    dueYearIndex: yearIndex,
    dueDay: obligation.dueDay,
    daysUntil: obligation.dueDay - day,
    amountCents: obligation.amountCents,
  };
}

/** Previous day result. */
export function previousDayResult(
  state: FarmState,
): DayResultObservation | undefined {
  const currentAbsoluteDay =
    state.clock.yearIndex * DAYS_PER_CROP_YEAR + state.clock.day - 1;
  if (state.clock.phase !== 'morning' || currentAbsoluteDay === 0) {
    return undefined;
  }
  const previousAbsoluteDay = currentAbsoluteDay - 1;
  const previousDate = {
    yearIndex: Math.floor(previousAbsoluteDay / DAYS_PER_CROP_YEAR),
    day: (previousAbsoluteDay % DAYS_PER_CROP_YEAR) + 1,
  };
  const previousPostings = state.ledger.postings.filter((posting) => {
    const postingClock = clockAtTick(posting.tick);
    return (
      postingClock.yearIndex === previousDate.yearIndex &&
      postingClock.day === previousDate.day
    );
  });
  const events = state.events
    .filter(
      (event) =>
        event.yearIndex === previousDate.yearIndex &&
        event.day === previousDate.day,
    )
    .map(
      (event): DayEventObservation => ({
        id: event.id,
        eventId: event.eventId,
        name: event.name,
        phase: event.phase,
        severity: event.severity,
      }),
    )
    .sort(byId);
  const completedWorkOrders = state.workOrders
    .filter((order) => {
      if (order.status !== 'complete' || order.lastProgressTick === null) {
        return false;
      }
      const completedClock = clockAtTick(order.lastProgressTick);
      return (
        completedClock.yearIndex === previousDate.yearIndex &&
        completedClock.day === previousDate.day
      );
    })
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      acres: order.acres,
    }))
    .sort(byId);
  const notices = state.notices
    .filter(
      (notice) =>
        notice.day === previousDate.day &&
        (notice.yearIndex ?? previousDate.yearIndex) === previousDate.yearIndex,
    )
    .map(
      (notice): NoticeObservation => ({
        id: notice.id,
        code: notice.code,
        message: notice.message,
        day: notice.day,
        yearIndex: notice.yearIndex ?? previousDate.yearIndex,
        phase: notice.phase,
        date: resolveDate(previousDate.yearIndex, notice.day, notice.phase),
      }),
    )
    .sort(byId);
  const workOrderOnPreviousDay = (order: WorkOrderState) => {
    const tick = order.lastProgressTick ?? order.createdTick;
    const orderClock = clockAtTick(tick);
    return (
      orderClock.yearIndex === previousDate.yearIndex &&
      orderClock.day === previousDate.day
    );
  };
  const failedWorkOrders = state.workOrders
    .filter(
      (order) => order.status === 'failed' && workOrderOnPreviousDay(order),
    )
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      reason: order.pausedReason,
    }))
    .sort(byId);
  const cancelledWorkOrders = state.workOrders
    .filter(
      (order) => order.status === 'cancelled' && workOrderOnPreviousDay(order),
    )
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      reason: order.pausedReason,
    }))
    .sort(byId);
  const pausedWorkOrders = state.workOrders
    .filter(
      (order) =>
        (order.status === 'paused_weather' ||
          order.status === 'paused_operator') &&
        order.pausedDay === previousDate.day &&
        (order.pausedYearIndex ?? previousDate.yearIndex) ===
          previousDate.yearIndex,
    )
    .map((order) => ({
      id: order.id,
      operation: order.operation,
      fieldId: order.fieldId,
      status: order.status,
      reason: order.pausedReason,
    }))
    .sort(byId);
  const financials = buildFinancialReport(state, {
    fromAbsoluteDay: previousAbsoluteDay,
    toAbsoluteDay: previousAbsoluteDay,
  });
  const dueYesterday = [
    ...state.obligations
      .filter((obligation) => obligation.dueDay === previousDate.day)
      .map(
        (obligation): DueYesterdayObservation => ({
          id: `obligation:${obligation.id}`,
          kind: obligation.kind,
          dueDay: obligation.dueDay,
          amountCents: obligation.amountCents,
        }),
      ),
    ...state.scheduled
      .filter(
        (item) =>
          (item.dueYearIndex ?? state.clock.yearIndex) ===
            previousDate.yearIndex && item.dueDay === previousDate.day,
      )
      .map(
        (item): DueYesterdayObservation => ({
          id: `scheduled:${item.id}`,
          kind: item.kind,
          dueDay: item.dueDay,
          amountCents: item.amountCents,
        }),
      ),
  ].sort(byId);
  const harvestsYesterday = (state.harvestLog ?? [])
    .filter(
      (entry) =>
        entry.yearIndex === previousDate.yearIndex &&
        entry.day === previousDate.day,
    )
    .map(
      (entry): HarvestYesterdayObservation => ({
        cropId: entry.cropId,
        bushels: entry.bushels,
        acres: entry.acres,
      }),
    )
    .sort((left, right) => compareCodeUnits(left.cropId, right.cropId));
  return {
    ...previousDate,
    postingCount: previousPostings.length,
    revenueCents: financials.revenueCents,
    expensesCents: financials.expensesCents,
    netCents: financials.netCents,
    events,
    notices,
    completedWorkOrders,
    ...(failedWorkOrders.length === 0 ? {} : { failedWorkOrders }),
    ...(cancelledWorkOrders.length === 0 ? {} : { cancelledWorkOrders }),
    ...(pausedWorkOrders.length === 0 ? {} : { pausedWorkOrders }),
    ...(dueYesterday.length === 0 ? {} : { dueYesterday }),
    ...(harvestsYesterday.length === 0 ? {} : { harvestsYesterday }),
  };
}

/** Scheduled deadline. */
export function scheduledDeadline(
  item: ScheduledItemState,
  yearIndex: number,
  day: number,
): DeadlineObservation {
  const dueYearIndex = item.dueYearIndex ?? yearIndex;
  return {
    id: `scheduled:${item.id}`,
    kind: item.kind,
    dueYearIndex,
    dueDay: item.dueDay,
    daysUntil:
      (dueYearIndex - yearIndex) * DAYS_PER_CROP_YEAR + item.dueDay - day,
    amountCents: item.amountCents,
  };
}

/** Crop-year distance to a named due date, never read from hidden data. */
export function daysUntilYearDay(
  dueYearIndex: number,
  dueDay: number,
  yearIndex: number,
  day: number,
): number {
  return (dueYearIndex - yearIndex) * DAYS_PER_CROP_YEAR + dueDay - day;
}

/**
 * Named deadlines already carried by optional state seams. Unlike payables,
 * these use a wider horizon because contracts and filings are booked ahead.
 */
export function namedDeadlines(
  state: FarmState,
  yearIndex: number,
  day: number,
): DeadlineObservation[] {
  const deadlines: DeadlineObservation[] = [];
  const push = (
    id: string,
    kind: string,
    dueYearIndex: number,
    dueDay: number,
    amountCents: number | null,
    enablingTool?: string,
  ) => {
    deadlines.push({
      id,
      kind,
      dueYearIndex,
      dueDay,
      daysUntil: daysUntilYearDay(dueYearIndex, dueDay, yearIndex, day),
      amountCents,
      ...(enablingTool === undefined ? {} : { enablingTool }),
    });
  };
  for (const contract of state.market?.contracts ?? []) {
    if (contract.status !== 'open' && contract.status !== 'pending_payment') {
      continue;
    }
    if (contract.quantity - contract.deliveredQuantity > 0) {
      push(
        `contract:delivery:${contract.id}`,
        'contract_delivery',
        contract.deliveryYearIndex,
        contract.deliveryDay,
        null,
      );
    }
    if (
      contract.status === 'pending_payment' &&
      contract.paymentYearIndex !== undefined &&
      contract.paymentDay !== undefined
    ) {
      push(
        `contract:payment:${contract.id}`,
        'contract_payment',
        contract.paymentYearIndex,
        contract.paymentDay,
        contract.receivableCents ?? null,
      );
    }
  }
  for (const policy of state.insurance?.policies ?? []) {
    push(
      `insurance:${policy.policyId}:sales_closing`,
      'insurance_sales_closing',
      yearIndex,
      policy.salesClosingDay,
      null,
    );
    push(
      `insurance:${policy.policyId}:acreage_report`,
      'insurance_acreage_report',
      yearIndex,
      policy.acreageReportDay,
      null,
    );
    push(
      `insurance:${policy.policyId}:premium_due`,
      'insurance_premium_due',
      yearIndex,
      policy.premiumDueDay,
      policy.premiumCents,
    );
  }
  for (const application of state.extendedSystems?.certifications
    ?.applications ?? []) {
    if (application.status === 'expired') continue;
    const expiresAt = application.expiresAt;
    if (expiresAt !== undefined) {
      push(
        `certification:${application.id}:expiry`,
        'certification_expiry',
        expiresAt.yearIndex,
        expiresAt.day,
        null,
      );
    }
    if (application.suspendedUntilDay !== undefined) {
      push(
        `certification:${application.id}:reinstatement`,
        'certification_reinstatement',
        application.suspendedUntilYearIndex ?? yearIndex,
        application.suspendedUntilDay,
        null,
      );
    }
  }
  for (const lease of state.leases?.agreements ?? []) {
    if (lease.terminated) continue;
    push(
      `lease:${lease.leaseId}:notice`,
      'lease_notice',
      yearIndex,
      lease.noticeDay,
      null,
    );
    push(
      `lease:${lease.leaseId}:renewal`,
      'lease_renewal',
      yearIndex,
      lease.renewalDay,
      null,
    );
  }
  for (const item of upcomingObligationItems(state, NAMED_DEADLINE_HORIZON_DAYS)
    .items) {
    if (item.kind !== 'lease_rent') continue;
    push(
      `lease_rent:${item.id}`,
      'lease_rent',
      item.dueYearIndex,
      item.dueDay,
      item.amountCents,
      'get_upcoming_obligations',
    );
  }
  const applications = state.programsState?.applications ?? [];
  for (const application of applications) {
    const policy = decodeNonCropPolicy(application);
    if (policy === null) continue;
    const reEnrolled = nonCropReEnrolledDay(applications, policy.policyId);
    if (!policyActive(policy.renewalDay, day, reEnrolled)) continue;
    push(
      `insurance:${policy.policyId}:non_crop_renewal`,
      'insurance_non_crop_renewal',
      yearIndex,
      policy.renewalDay,
      null,
      'enroll_non_crop_policy',
    );
  }
  for (const requirement of COMPLIANCE_FILING_REQUIREMENTS) {
    if (requirement.dueDay === undefined) continue;
    if (complianceFiledDay(applications, requirement.id) !== null) continue;
    push(
      `filing:${requirement.id}`,
      'compliance_filing',
      yearIndex,
      requirement.dueDay,
      null,
      'file_report',
    );
  }
  const labourFilings = state.extendedSystems?.labourCompliance?.filings ?? [];
  for (const requirement of LABOUR_FILING_REQUIREMENTS) {
    if (
      labourFilings.some(
        (filing) =>
          filing.filingId === requirement.id && filing.yearIndex === yearIndex,
      )
    ) {
      continue;
    }
    push(
      `labour_filing:${requirement.id}:${yearIndex}`,
      'labour_filing',
      yearIndex,
      requirement.dueDay,
      null,
      'file_labour_compliance',
    );
  }
  if ((state.labour?.workers.length ?? 0) > 0) {
    push(
      `payroll:${yearIndex}`,
      'payroll',
      yearIndex,
      state.labour?.payrollDueDay ?? 7,
      state.labour?.wagesPayableCents ?? 0,
      'pay_payroll',
    );
  }
  const safetyDone = (state.programsState?.applications ?? []).some((entry) =>
    entry.startsWith(`safety_inspection_done:${yearIndex}`),
  );
  if (
    !safetyDone &&
    day >= SAFETY_INSPECTION_INTERVAL_DAYS - NAMED_DEADLINE_HORIZON_DAYS
  ) {
    push(
      `safety:inspection:${yearIndex}`,
      'safety_inspection',
      yearIndex,
      SAFETY_INSPECTION_INTERVAL_DAYS,
      null,
      'get_safety_status',
    );
  }
  const power = state.extendedSystems?.power;
  if (power !== undefined) {
    if (!power.gridUp) {
      const endDay = Math.max(
        1,
        Math.min(365, day + Math.max(0, power.outageDaysRemaining)),
      );
      push(
        `power:outage_end:${yearIndex}:${endDay}`,
        'power_outage_end',
        yearIndex,
        endDay,
        null,
        'get_power_status',
      );
    }
    if (power.generatorFuelL <= 0) {
      push(
        `fuel:generator:${yearIndex}:${day}`,
        'generator_refuel',
        yearIndex,
        day,
        null,
        'refuel',
      );
    }
  }
  const taxForm = stateDerivedTaxPosition(state);
  for (const dueDay of [90, 180, 270, 360]) {
    push(
      `tax:estimated:${yearIndex}:${dueDay}`,
      'estimated_tax_payment',
      yearIndex,
      dueDay,
      Math.round(taxForm.taxDueCents / 4),
      'pay_estimated_tax',
    );
  }
  push(
    `tax:annual:${yearIndex}`,
    'tax_return',
    yearIndex,
    365,
    taxForm.balanceDueCents,
    'file_tax_return',
  );
  return deadlines;
}

export function perennialPaybackAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  for (const field of state.fields) {
    const block = field.perennialBlock;
    if (block === undefined) continue;
    const profile = Object.hasOwn(PERENNIAL_PROFILES, block.cropId)
      ? PERENNIAL_PROFILES[block.cropId as keyof typeof PERENNIAL_PROFILES]
      : undefined;
    if (profile === undefined) continue;
    const ageYears = state.clock.yearIndex - block.establishedYearIndex + 1;
    const yearsToBearing = Math.max(0, profile.bearingAgeYears - ageYears);
    const establishmentCents = perennialBlockValueCents(
      field,
      block.cropId as keyof typeof PERENNIAL_PROFILES,
      block.trainingSystem as never,
    );
    const realizableCents = Math.round(
      field.acres * profile.yieldLbPerAcreAtBearing * profile.priceCentsPerLb,
    );
    if (yearsToBearing <= 0 && realizableCents > establishmentCents) continue;
    alerts.push({
      id: `perennial:${field.id}:payback`,
      kind: 'event',
      severity: yearsToBearing > 0 ? 'medium' : 'low',
      message: `Perennial block on ${field.id} cannot repay within the 365-day horizon: ${yearsToBearing} year(s) to bearing, realizable ${realizableCents}c against ${establishmentCents}c establishment cost`,
    });
  }
  return alerts;
}

/** Environmental-readiness alerts; every actionable alert names its enabling tool. */
export function environmentalReadinessAlerts(
  state: FarmState,
  todayWeather: ReturnType<typeof dailyWeather> | undefined,
): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  const clock = state.clock;
  for (const field of state.fields) {
    const wfps = waterFilledPoreSpace(field.soil);
    if (wfps > 0.6) {
      alerts.push({
        id: `soil:wfps:${field.id}`,
        kind: 'event',
        severity: wfps > 0.85 ? 'high' : 'medium',
        message: `${field.id} water-filled pore space is ${Math.round(wfps * 100)}% (>60% anaerobic onset): denitrification and waterlogging losses apply; call get_drainage_risk`,
        enablingTool: 'get_drainage_risk',
      });
    }
    if (field.drainage?.tileBlowout === true) {
      alerts.push({
        id: `drainage:blowout:${field.id}`,
        kind: 'event',
        severity: 'high',
        message: `${field.id} has a blown-out tile run: effective drainage is throttled to 15%; call repair_tile`,
        enablingTool: 'repair_tile',
      });
    }
    if (
      (field.erosionLossKgHa ?? 0) > 0 ||
      (field.cropStand?.soilLostKgHa ?? 0) > 0
    ) {
      alerts.push({
        id: `soil:erosion:${field.id}`,
        kind: 'event',
        severity: 'medium',
        message: `${field.id} is losing topsoil and nutrients to erosion; call get_erosion_status and keep cover on the field`,
        enablingTool: 'get_erosion_status',
      });
    }
    if (
      (field.erosionLossKgHa ?? 0) > 0 ||
      field.soil.phosphorusKgHa > 12 ||
      field.soil.potassiumKgHa > 90
    ) {
      alerts.push({
        id: `nutrient:status:${field.id}`,
        kind: 'event',
        severity: 'low',
        message: `${field.id} nutrient pools have a runoff/sufficiency concern; call get_nutrient_status and get_nitrogen_balance`,
        enablingTool: 'get_nutrient_status',
      });
    }
    const winter = winterisationStatus({
      ...(field.winterisedYearIndex === undefined
        ? {}
        : { winterisedYearIndex: field.winterisedYearIndex }),
      ...(field.winterisedDay === undefined
        ? {}
        : { winterisedDay: field.winterisedDay }),
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
    if (winter.overdue) {
      alerts.push({
        id: `winterisation:${field.id}`,
        kind: 'event',
        severity: 'high',
        message: `${field.id} irrigation is not winterised past day ${winter.dueDay}: burst pipes will be billed; call winterise_irrigation`,
        enablingTool: 'winterise_irrigation',
      });
    }
    const stand = field.cropStand;
    if (stand !== undefined) {
      if (stand.replantRecommended === true) {
        alerts.push({
          id: `crop:replant:${field.id}`,
          kind: 'event',
          severity: 'high',
          message: `${field.id} stand is below replant population; call get_replant_advice before deciding`,
          enablingTool: 'get_replant_advice',
        });
      }
      if ((stand.crustLossPct ?? 0) >= 10) {
        alerts.push({
          id: `crop:crust:${field.id}`,
          kind: 'event',
          severity: 'medium',
          message: `${field.id} crusting cost ${Math.round(stand.crustLossPct ?? 0)}% of emergence; call get_replant_advice`,
          enablingTool: 'get_replant_advice',
        });
      }
      if ((stand.hailDamagePct ?? 0) >= 0.2) {
        alerts.push({
          id: `crop:hail:${field.id}`,
          kind: 'event',
          severity: 'medium',
          message: `${field.id} has ${Math.round((stand.hailDamagePct ?? 0) * 100)}% hail damage; check get_field_microclimate exposure`,
          enablingTool: 'get_field_microclimate',
        });
      }
      if ((stand.frostDamagePct ?? 0) >= 0.2) {
        alerts.push({
          id: `crop:frost:${field.id}`,
          kind: 'event',
          severity: 'medium',
          message: `${field.id} has ${Math.round((stand.frostDamagePct ?? 0) * 100)}% frost injury; review frost protection before the next cold night`,
          enablingTool: 'get_field_microclimate',
        });
      }
      if ((stand.floweringHotDays ?? 0) >= 2) {
        alerts.push({
          id: `crop:flowering_heat:${field.id}`,
          kind: 'event',
          severity: 'high',
          message: `${field.id} has ${stand.floweringHotDays} hot flowering day(s): heat/shatter yield loss applies; irrigate or adjust variety next season${
            stand.predictedFloweringDay === undefined
              ? ''
              : ` (flowering projected day ${stand.predictedFloweringDay})`
          }`,
          enablingTool: 'get_field_status',
        });
      }
      if ((stand.infectionPressure ?? 0) >= 0.5) {
        alerts.push({
          id: `crop:infection:${field.id}`,
          kind: 'event',
          severity: 'medium',
          message: `${field.id} leaf-wetness disease pressure is ${Math.round((stand.infectionPressure ?? 0) * 100)}%; call get_spray_stop_status before spraying`,
          enablingTool: 'get_spray_stop_status',
        });
      }
      if (
        stand.waterStressKyStage !== undefined &&
        (stand.etDeficitFactor ?? 1) < 0.85
      ) {
        alerts.push({
          id: `crop:water_stress:${field.id}`,
          kind: 'event',
          severity: 'medium',
          message: `${field.id} is in stage ${stand.waterStressKyStage} with ET deficit factor ${(stand.etDeficitFactor ?? 1).toFixed(2)}; check irrigation`,
          enablingTool: 'get_soil_report',
        });
      }
    }
  }
  for (const machine of state.machinery.machines) {
    if ((machine.coldStartRiskPct ?? 0) >= 25) {
      alerts.push({
        id: `machine:cold_start:${machine.machineId}`,
        kind: 'event',
        severity: 'medium',
        message: `${machine.machineId} cold-start failure risk is ${Math.round(machine.coldStartRiskPct ?? 0)}%; keep it in the shed or refuel with winter diesel`,
        enablingTool: 'configure_machine',
      });
    }
    if (machine.laidUp === true) {
      alerts.push({
        id: `machine:laid_up:${machine.machineId}`,
        kind: 'event',
        severity: 'low',
        message: `${machine.machineId} is laid up for winter; it will not take weather damage until spring`,
        enablingTool: 'configure_machine',
      });
    }
    if ((machine.mudWorkHours ?? 0) >= 2) {
      alerts.push({
        id: `machine:mud:${machine.machineId}`,
        kind: 'event',
        severity: 'medium',
        message: `${machine.machineId} has ${machine.mudWorkHours} mud-work hour(s): accelerated wear and fuel use; check get_field_status trafficability`,
        enablingTool: 'get_field_status',
      });
    }
  }
  const power = state.extendedSystems?.power;
  if (power !== undefined && !power.gridUp) {
    alerts.push({
      id: 'power:outage',
      kind: 'event',
      severity: 'high',
      message: `Grid outage${power.cause === undefined ? '' : ` (${power.cause})`}: ${power.outageDaysRemaining} day(s) remaining; call get_power_status and refuel_generator`,
      enablingTool: 'get_power_status',
    });
  }
  for (const herd of state.livestock) {
    if ((herd.waterQuality?.frozenFraction ?? 0) >= 0.5) {
      alerts.push({
        id: `water:freeze:${herd.id}`,
        kind: 'event',
        severity: 'high',
        message: `${herd.id} stock water is ${Math.round((herd.waterQuality?.frozenFraction ?? 0) * 100)}% frozen; heat the drinker or haul water`,
        enablingTool: 'manage_water_ops',
      });
    }
    const newbornHead = herd.colostrum?.newborns ?? 0;
    if (newbornHead > 0) {
      const beddingDay = herd.care?.lastBeddingDay;
      const beddingDry =
        beddingDay === undefined ? undefined : clock.day - beddingDay <= 2;
      const assessment = assessColdWetNewborn({
        ...(herd.shelterKind === undefined
          ? {}
          : { shelterKind: herd.shelterKind }),
        ...(beddingDry === undefined ? {} : { beddingDry }),
        ...(todayWeather === undefined
          ? {}
          : {
              tMinC: todayWeather.tMinC,
              precipMm: todayWeather.precipMm,
            }),
        newborn: true,
      });
      if (assessment.code === 'COLD_WET_RISK') {
        alerts.push({
          id: `newborn:cold_wet:${herd.id}`,
          kind: 'event',
          severity: 'high',
          message: `${newbornHead} newborn head at cold-wet risk: ${assessment.note}; provide shelter and dry bedding`,
          enablingTool: 'manage_livestock',
        });
      }
    }
    if (herd.speciesId === 'dairy_cow' && (herd.tankTempC ?? 3) > 3) {
      alerts.push({
        id: `dairy:tank:${herd.id}`,
        kind: 'event',
        severity: 'high',
        message: `${herd.id} bulk tank is ${herd.tankTempC}C: call cool_tank before the load is dumped`,
        enablingTool: 'manage_livestock',
      });
    }
    if (
      (herd.predation?.events.length ?? 0) > 0 &&
      herd.housing !== 'confined'
    ) {
      alerts.push({
        id: `predation:risk:${herd.id}`,
        kind: 'event',
        severity: 'medium',
        message: `${herd.id} has recorded predation events on range housing; move to a barn or install controls`,
        enablingTool: 'move_herd',
      });
    }
  }
  return alerts;
}

/** Enterprise alerts derived only from live domain state, never hidden truth. */
export function enterpriseAlerts(state: FarmState): AlertObservation[] {
  const alerts: AlertObservation[] = [];
  const clock = state.clock;
  const ownerInjury = state.extendedSystems?.ownerInjury;
  const ownerStatus = state.extendedSystems?.ownerLifecycle?.status;
  if (
    ownerInjury?.unavailable === true ||
    ownerStatus === 'ill' ||
    ownerStatus === 'retired' ||
    ownerStatus === 'deceased'
  ) {
    const guidance = ownerRecoveryGuidance(state);
    alerts.push({
      id: 'owner:recovery',
      kind: 'event',
      severity: 'medium',
      message: `Owner labour unavailable; recovery guidance: ${guidance.alternatives.join(', ')}`,
      ...(guidance.alternatives[0] === undefined
        ? {}
        : { requires: guidance.alternatives[0] }),
    });
  }
  for (const capability of domainCapabilityMap(state)) {
    if (!capability.enabled || capability.present) continue;
    alerts.push({
      id: `domain:${capability.domain}`,
      kind: 'event',
      severity: 'high',
      message: `active domain ${capability.domain} is not configured: ${capability.note}`,
    });
  }
  for (const herd of state.livestock) {
    if (herd.speciesId === 'dairy_cow') {
      const coolerFailure = state.notices.some(
        (notice) =>
          notice.code === 'COOLER_FAILURE' && notice.day === clock.day,
      );
      const dump = tankDumpNotice({
        herdId: herd.id,
        isDairy: true,
        night: true,
        coolerFailure,
        dumpShare: 0,
        productUnits: herd.productUnits ?? 0,
        tankTempC: herd.tankTempC ?? 3,
      });
      if (dump !== null && ((herd.tankTempC ?? 3) > 3 || coolerFailure)) {
        alerts.push({
          id: `dairy:${herd.id}:${dump.idSuffix}`,
          kind: 'finance',
          severity: 'high',
          message: dump.message,
        });
      }
      if (herd.lactationDay !== undefined && shouldDryOff(herd.lactationDay)) {
        alerts.push({
          id: `dairy:${herd.id}:dry_off`,
          kind: 'event',
          severity: 'medium',
          message: `${herd.id} is due for dry-off at ${herd.lactationDay} days in milk; call manage_livestock to dry off`,
        });
      }
    }
    const breeding = herd.breeding;
    if (breeding?.status === 'bred') {
      const gestationDays =
        BREEDING_WINDOWS[breeding.species]?.gestationDays ?? 0;
      const daysRemaining = gestationDays - breeding.daysBred;
      if (daysRemaining <= 14) {
        alerts.push({
          id: `calving:${herd.id}:due`,
          kind: 'event',
          severity: daysRemaining <= 0 ? 'high' : 'medium',
          message: `${herd.id} is ${daysRemaining} day(s) from calving; check colostrum and housing`,
        });
      }
    }
    if (
      herd.head > 0 &&
      (herd.disease !== undefined || (herd.healthPct ?? 100) < 40)
    ) {
      alerts.push({
        id: `herd:${herd.id}:attrition_risk`,
        kind: 'event',
        severity: 'high',
        message: `${herd.id} has active disease or critical health; call get_herd_status and treat to avoid attrition`,
      });
    }
  }
  for (const item of state.scheduled) {
    if (item.kind !== 'parturition') continue;
    const dueDay = (item.dueYearIndex ?? clock.yearIndex) * 365 + item.dueDay;
    const now = clock.yearIndex * 365 + clock.day;
    if (dueDay - now > 14 || dueDay - now < 0) continue;
    alerts.push({
      id: `calving:${item.id}:scheduled`,
      kind: 'event',
      severity: 'medium',
      message: `Scheduled calving ${item.id} is due in ${dueDay - now} day(s)`,
    });
  }
  for (const pond of state.extendedSystems?.aquaculture?.ponds ?? []) {
    const status = fishPondStatus(pond, clock);
    if (status.harvestReady) {
      alerts.push({
        id: `pond:${pond.id}:harvest_ready`,
        kind: 'event',
        severity: 'medium',
        message: `Fish pond ${pond.id} is harvest-ready; call harvest_fish_pond`,
        requires: 'harvest_fish_pond',
      });
    } else if (
      status.fingerlings > 0 &&
      (pond.fingerlings !== undefined ? status.healthPct : 100) < 60
    ) {
      alerts.push({
        id: `pond:${pond.id}:health`,
        kind: 'event',
        severity: 'medium',
        message: `Fish pond ${pond.id} health is ${status.healthPct}%; call care_for_fish_pond`,
      });
    }
  }
  for (const field of state.fields) {
    if (!coverTerminationReady(field, clock)) continue;
    const intercrop = field.intercrop;
    if (intercrop === undefined) continue;
    alerts.push({
      id: `field:${field.id}:cover_ready`,
      kind: 'work_order',
      severity: 'medium',
      message: `Cover crop ${intercrop.companionId} is standing on ${field.id}; terminate to bank nitrogen or graze a ruminant herd`,
      requires: 'terminate_intercrop',
    });
  }
  return alerts;
}

/** Spoilage alert sourced only from an existing value-added seam. */
export function valueAddedAlerts(state: FarmState): AlertObservation[] {
  const valueAdded = state.extendedSystems?.valueAdded;
  if (valueAdded === undefined) return [];
  const spoiled = valueAdded.batches.filter((batch) => batch.spoiled).length;
  if (spoiled === 0) return [];
  return [
    {
      id: 'value_added:spoilage',
      kind: 'finance',
      severity: 'medium',
      message: `${spoiled} value-added batch(es) spoiled; call get_value_added_status to review finished lots`,
    },
  ];
}

/** Compact value-added state for observation, derived without invented fields. */
export function valueAddedObservation(valueAdded: ValueAddedState) {
  const spoiledBatches = valueAdded.batches.filter(
    (batch) => batch.spoiled,
  ).length;
  return {
    hasLines: valueAdded.lines.length > 0,
    lineCount: valueAdded.lines.length,
    batchCount: valueAdded.batches.length,
    batchesInFlight: valueAdded.batches.length - spoiledBatches,
    spoiledBatches,
  };
}

export function optionalChanges<
  K extends keyof NonNullable<ObservationDelta['changes']>,
  T extends { readonly id: string },
>(key: K, previous: readonly T[], current: readonly T[]) {
  const changes = recordChanges(previous, current);
  return changes === undefined ? {} : { [key]: changes };
}

function recordChanges<T extends { readonly id: string }>(
  previous: readonly T[],
  current: readonly T[],
): RecordChanges<T> | undefined {
  const previousById = new Map(previous.map((record) => [record.id, record]));
  const currentById = new Map(current.map((record) => [record.id, record]));
  const added = current.filter((record) => !previousById.has(record.id));
  const changed = current.filter((record) => {
    const oldRecord = previousById.get(record.id);
    return (
      oldRecord !== undefined &&
      JSON.stringify(oldRecord) !== JSON.stringify(record)
    );
  });
  const removedIds = previous
    .filter((record) => !currentById.has(record.id))
    .map((record) => record.id);
  if (added.length === 0 && changed.length === 0 && removedIds.length === 0) {
    return undefined;
  }
  return { added, changed, removedIds };
}

/** Read tool that explains a notice code, when one is published. */
export function noticeEnablingTool(code: string): string | undefined {
  switch (code) {
    case 'AUTOMATION_EXECUTED':
      return 'get_action_capacity';
    case 'OVERDUE_ORDER':
    case 'CROP_SETTLEMENT_FAILED':
      return 'get_work_order_resume';
    case 'MACHINE_BREAKDOWN':
      return 'repair_machine';
    case 'ELEVATOR_REJECTED':
      return 'manage_storage';
    default:
      return undefined;
  }
}

/**
 * Actionable read/act tool for alerts whose text carries no explicit call hint.
 * Keeps sell-side and valuation notices linked to a discoverable next step.
 */
export function salesAlertEnablingTool(
  alert: AlertObservation,
): string | undefined {
  const id = alert.id;
  if (id.startsWith('perennial:')) return 'get_perennial_status';
  if (id.startsWith('value_added:')) return 'get_value_added_status';
  if (id.startsWith('pond:')) {
    return id.endsWith(':harvest_ready')
      ? 'harvest_fish_pond'
      : 'manage_fish_pond';
  }
  if (id.startsWith('dairy:')) return 'manage_livestock';
  if (id.startsWith('calving:') || id.startsWith('herd:')) {
    return 'get_herd_status';
  }
  if (id.startsWith('field:') && id.endsWith(':cover_ready')) {
    return 'terminate_intercrop';
  }
  if (id.startsWith('domain:')) return 'get_action_capacity';
  if (id.startsWith('crew:')) return 'get_task_queue';
  return undefined;
}

/** Alert priority. */
export function alertPriority(alert: AlertObservation): number {
  if (alert.severity === 'high') return 0;
  if (alert.severity === 'medium') return 1;
  if (alert.severity === 'low') return 2;
  return 3;
}

/** Orders records by id with code-unit comparison (never locale-sensitive).
 *
 * This ordering reaches observation JSON, prompts, and transcript hashes, so
 * it must be identical on every ICU/locale configuration.
 */
export function byId(
  left: { readonly id: string },
  right: { readonly id: string },
) {
  return compareCodeUnits(left.id, right.id);
}

/** Quiet-day wake helpers live in realism/zone-observation.ts.
 *
 * Re-exported here so existing observe.ts importers keep working; new code
 * should import the realism module directly.
 */
export {
  criticalWakeAlerts,
  quietDayHint,
  shouldWakeEarlyForAlerts,
  type WakeInterrupt,
} from './realism/zone-observation.ts';
