import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noOverflow360 } from '../../../support/probes.ts';

/**
 * Soil-lab-latency farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Soil lab card in More Tools, the
 * pending-result inbox card, the soil report drawer and the nitrate credit line
 * in the fertilise dialog.
 *
 * Analysis (Partially supported): The engine already models the whole wait
 * honestly (composite cost, seeded 1-3 business-day turnaround, an availability
 * date, sampling invalidation and a Night-settled nitrate credit), but the
 * dashboard shows almost none of it: there is no pending card, no report drawer
 * and no credit line, and the sample form asks for conditions the engine
 * explicitly ignores.
 *
 * Results (prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer):
 * verdict ready-with-findings across 8 audited stages; findings 1 high (L1 the
 * waterlogging sampling warning can never fire - WFPS is bounded below 0.6 by
 * field capacity while the threshold is 0.9), 3 medium (L2 scouting cannot vary
 * sampling conditions, L3 the displayed credit is not the applied credit, L4
 * the credit never changes an applied fertiliser rate), 2 low (L5, L6). The
 * seeded 1-3 business-day turnaround and the availability gate are real.
 */
const prompt = loadPrompt('extra-prompts/information/15-soil-lab-latency-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A pending sample shows no value until its available day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no pending soil sample card exists, so no "in the lab, available day N" state withholds a value',
    );
    await expect(office.getByText(/in the lab, available day/i)).toBeVisible();
  });

  test('The report shows the sampling conditions, confidence and age.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no soil report drawer exists with sampling conditions, a confidence band and an age',
    );
    await expect(office.getByText(/sampling conditions/i)).toBeVisible();
  });

  test('The nitrate credit appears only after the report is available and cites it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no nitrate credit line is rendered in the fertilise dialog, so it can neither be withheld nor cited - L3 also shows the displayed credit is the potential one, not the amount Night actually applied',
    );
    await expect(
      office.getByText(/Nitrate credit from the day-\d+ report/i),
    ).toBeVisible();
  });

  test('Different sampling conditions visibly change the reported reading.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Nutrient gauges').first()).toBeVisible();
    test.fail(
      true,
      'gap: the sample form asks for sampling conditions the engine explicitly ignores and echoes, there is no composite cost preview, and no two reports exist to compare - L2 shows scout_field_visit cannot vary conditions, and L1 shows the waterlogging warning is unreachable',
    );
    await expect(office.getByText(/composite cost/i)).toBeVisible();
  });

  test('No raw sample id, tool name or JSON appears on the lab card, pending card or report drawer.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Desk settings' }).click();
    const list = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Information records' })
      .first();
    await expect(list.getByRole('textbox', { name: 'Search information records' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no Soil lab card, and the information record list prints raw record ids in monospace',
    );
    await expect(list.locator('.font-mono')).toHaveCount(0);
    await expect(office.getByText(/Soil lab card/i)).toBeVisible();
  });

  test('The pending card shows a day count and no numeric value before the available day; it says "day unknown" when the lab publishes no turnaround.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no pending sample card exists, so neither the "day 3 of 4 business days" count nor the "day unknown" fallback is rendered',
    );
    await expect(office.getByText(/business days/i)).toBeVisible();
  });

  test('The nitrate credit line carries its unit, its source report day and a link, and the fertilise rate previews the nitrogen rate before and after the credit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no nitrate credit line exists with kg N/ha, a source report day and a link, and the fertilise dialog has no before/after rate preview',
    );
    await expect(office.getByText(/kg N\/ha/i)).toBeVisible();
  });

  test('The report drawer works at 360 px with no horizontal overflow and closes on Escape with focus returned to the inbox card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the soil report drawer does not exist, so it cannot be measured at 360 px or closed with Escape back to the inbox card',
    );
    await expect(page.getByRole('dialog', { name: /soil report/i })).toBeVisible();
  });

  test('A test names the latency rule: the credit is absent before the available day and present after it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: with no pending sample and no nitrate credit, the before/after availability rule cannot be observed',
    );
    await expect(office.getByText(/credit .*not available until/i)).toBeVisible();
  });
});
