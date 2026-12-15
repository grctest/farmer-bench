import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Spray-ticket writer farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Spray desk with the Ticket composer,
 * Stop-rule card, Drift-exposure preview and Execution board; the spray-card
 * verification in the Field desk; suggestion cards ("Read-back does not match
 * the ticket day"); journal and inbox results.
 *
 * Analysis (Partially supported): the spray tool accepts every ticket field
 * and the engine scores completeness, prices drift and settles stop-rule
 * breaches, but the Guided Farm has no Ticket composer, completeness meter,
 * drift-exposure preview or read-back comparison; the ticket fields sit in the
 * generic "More arguments" drawer and none of the scoring is visible.
 */
const prompt = loadPrompt('scenario-prompts/85-spray-ticket-writer-farmer.md');

/** The farm office with the Fields desk open. */
async function fieldsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Fields');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The composer names each missing field and shows completeness before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    // The field board publishes a spray stop line...
    await expect(office.getByText('Field environment').first()).toBeVisible();
    await expect(office.getByText(/Spray( stop not reported|:)/).first()).toBeVisible();
    // ...but there is no ticket composer with a completeness meter.
    test.fail(
      true,
      'gap: there is no Ticket composer - the ticket fields are optional flattened inputs under "More arguments", with no completeness meter and no named missing field',
    );
    await expect(office.getByText(/completeness/i).first()).toBeVisible();
  });

  test('Drift exposure is labelled an estimate and changes with ticket completeness.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no drift-exposure preview, so no estimate label and no completeness-linked band exist - the multiplier is applied engine-side and never surfaced',
    );
    await expect(office.getByRole('region', { name: /drift/i })).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('A stop-rule breach produces a receipt with the reading, time and charge.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no stop-rule card and no breach receipt - a breach pauses the order and writes a generic notice, with no reading, time or charge shown',
    );
    await expect(office.getByText(/breach/i).first()).toBeVisible();
  });

  test('The read-back is compared to the ticket identity and day.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: the read-back is a confirmed flag with no side-by-side identity and day comparison',
    );
    await expect(office.getByText(/read-back/i).first()).toBeVisible();
  });

  test('If instruction text is advisory, the UI says so instead of showing a fake grade.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no instruction grade at all, so the UI neither grades the text nor says it is advisory in the strict-policy path',
    );
    await expect(office.getByText(/advisory/i).first()).toBeVisible();
  });

  test('Coverage verification compares planned and applied values.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: the coverage receipt exists on the Work Orders desk, but nothing on the spray surface compares planned and applied coverage for the pass, and no link carries the ticket to it',
    );
    await expect(
      office.getByText(/planned.*applied|planned coverage/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON, ticket id or machine id appears on the composer; the ticket is referenced by field, product and day, and the id is secondary text in the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no composer at all - the field rows print raw field ids, and the ticket is not represented by field, product and day',
    );
    await expect(office.getByRole('region', { name: /ticket/i })).toBeVisible();
  });

  test('Rate, buffer, stop thresholds and acres are bounded, unit-labelled and defaulted from the label and the map with the source shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there are no rate, buffer or stop-threshold inputs in a composer, so none can be bounded, unit-labelled, defaulted or sourced',
    );
    await expect(
      office.getByRole('spinbutton', { name: /rate/i }),
    ).toBeVisible();
  });

  test('The composer shows the field, product, qualification and current conditions beside each choice, and the deal - rate x acres, drift band, cost - before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no composer, so qualification and conditions never sit beside a choice and no rate x acres cost deal is previewed',
    );
    await expect(office.getByText(/rate\s*[x×]\s*acres/i).first()).toBeVisible();
  });

  test('Booking and execution each end in an in-dialog receipt with `Do another`; a breach receipt carries the reading, time and charge.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no booking or execution flow on a composer, so no receipt with `Do another` and no breach receipt exist',
    );
    await expect(office.getByText(/Do another/).first()).toBeVisible();
  });

  test('A blank optional field reads "not set", never 0; the drift band is labelled estimate with its range.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no ticket form, so a blank optional field has no "not set" wording and no drift band exists to carry an estimate label and range',
    );
    await expect(office.getByText(/not set/i).first()).toBeVisible();
  });

  test('The composer renders at 360 px without horizontal overflow and passes axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no composer to render at 360 px or axe-scan; only the Field desk exists inside the office dialog',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByRole('region', { name: /ticket/i })).toBeVisible();
  });

  test('A test names the behaviour: booking with a missing buffer names the field, prices the higher drift band and never shows it as zero metres.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: no booking can be attempted with a missing buffer, so the field is never named, no drift band is priced and no "not set" metres are shown',
    );
    await expect(office.getByText(/higher drift band/i).first()).toBeVisible();
    await expect(office.getByText(/not set.*m|buffer.*not set/i).first()).toBeVisible();
  });
});
