import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Solar-radiation-generation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Enterprise desk "Solar" card, the daily
 * production strip, the contract card and the settlement ticket.
 *
 * Analysis (Partially supported): the engine publishes a daily solar radiation
 * record, meters solar generation from it, settles contracted and exported
 * kWh, and the Water desk's Energy & export card lists capacity, capital,
 * annual revenue and last settled kWh while the Market desk carries the export
 * slice, but there is no Solar card, production strip, contract card,
 * settlement receipt or payback panel, and no surface ever shows the radiation
 * record or the estimate-versus-settled line.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/solar-radiation-generation-farmer):
 * verdict Partly live; findings 3 high, 5 medium, 3 low.
 */
const prompt = loadPrompt('environmental-prompts/42-solar-radiation-generation-farmer.md');

/** The Farm office dialog on the Water & Energy desk. */
async function openEnergy(page: Page): Promise<Locator> {
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('button', { name: 'Water & Energy', exact: true }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The solar card shows daily radiation with a forecast band, capacity and contract terms.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openEnergy(page);
    // Supported today: the energy site rows on the Water desk.
    await expect(office.getByText('Energy & export')).toBeVisible();
    await expect(
      office.getByText(/Energy sites settle once a year/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Solar card; no daily radiation, forecast band, panel capacity or contract terms are published on the Enterprise desk - SR-04 finds no contract object at all (a constant 8 c/kWh tariff), and SR-11 leaves the metered per-site results unpublished',
    );
    await expect(office.getByText(/MJ\/m²/)).toBeVisible();
    await expect(office.getByText(/\d+ kW(?!h)/)).toBeVisible();
  });

  test('A cloudy day visibly produces less energy than a sunny day, and a conversion changes real state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openEnergy(page);
    await expect(office.getByText('Export meter')).toBeVisible();
    test.fail(
      true,
      'gap: no solar production strip exists, so sunny and cloudy days cannot be compared and no conversion action changes state; results stage 4 confirms conversion is a real field-locking mutation, but SR-10 leaves capacity, PR and economics provisional and SR-02 keeps payback off the metered kWh',
    );
    await expect(office.getByText(/cloudy/i)).toBeVisible();
    await expect(office.getByText(/sunny/i)).toBeVisible();
  });

  test('Settlement posts an invoice ticket with kWh, rate and payment, and states its period.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openEnergy(page);
    await expect(office.getByText('Energy & export')).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement ticket; kWh, rate, gross, fees and net are never itemized with a period - SR-01 has settlement ungated by day (a day-1 call collects the whole year with hindsight), SR-05 sums unrealized weather, and SR-11 leaves the metered kWh unpublished',
    );
    await expect(office.getByText(/kWh delivered/i)).toBeVisible();
    await expect(office.getByText(/period/i).first()).toBeVisible();
  });

  test('Payback is labeled an estimate with its assumptions, or unavailable when settled output is insufficient.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openEnergy(page);
    test.fail(
      true,
      'gap: there is no payback panel: capital cost is never compared with settled revenue, and no estimate or unavailable state is shown - SR-02 computes payback from two flat constants (always 7.5 years), ignoring radiation, condition, floors and tariffs',
    );
    await expect(office.getByText(/payback/i)).toBeVisible();
  });

  test('An unavailable radiation record shows an honest unavailable state, never zero production.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openEnergy(page);
    test.fail(
      true,
      'gap: no radiation record is displayed at all, so an unavailable day cannot be distinguished from a zero-production day; SR-09 also has settlement silently substitute a clear-sky fallback per missing weather day without disclosure',
    );
    await expect(office.getByText(/radiation.*unavailable/i)).toBeVisible();
  });

  test('No raw tool name, JSON or contract id appears on a player surface; Build and Settle each show the deal - cost or payment, estimates labelled - before commitment and Settle ends in a ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openEnergy(page);
    test.fail(
      true,
      'gap: there is no Build or Settle dialog; no capital cost, production estimate or expected payment is shown before commitment and no ticket follows; SR-06 also reports -330,000 c/acre when the booked NAV step is -450,000',
    );
    await expect(office.getByText(/capital cost/i)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled (`kW`, `kWh`, `MJ/m²`, currency), acres default sensibly, and estimates are visually and textually distinct from settled values.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openEnergy(page);
    test.fail(
      true,
      'gap: no solar numbers exist to bound or label; there is no acreage control and no estimate/settled distinction - SR-10 leaves the economics uncalibrated against the Ames anchor, and SR-06 makes the published NAV delta disagree with the booked one',
    );
    await expect(office.getByText(/MJ\/m²/)).toBeVisible();
    await expect(office.getByText(/\d+ kW(?!h)/)).toBeVisible();
  });

  test('The settlement dialog is keyboard complete with Escape and focus return, and the ticket is a live region.', async ({
    page,
  }) => {
    await startFarm(page);
    await openEnergy(page);
    test.fail(
      true,
      'gap: there is no settlement dialog to keyboard through and no ticket live region',
    );
    await expect(page.getByRole('dialog', { name: /settle/i })).toBeVisible();
  });

  test('The solar card and production strip have no horizontal overflow at 360 px and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openEnergy(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names the behaviour: a cloudy day produces less than a sunny day, and a settlement decreases the contract volume and posts the net to the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openEnergy(page);
    test.fail(
      true,
      'gap: no solar production or settlement exists, so a cloudy/sunny comparison and a contract-volume decrease cannot be observed; SR-01 settles the full year on any call and SR-04 has no contract volume to decrease',
    );
    await expect(office.getByText(/remaining volume/i)).toBeVisible();
  });
});
