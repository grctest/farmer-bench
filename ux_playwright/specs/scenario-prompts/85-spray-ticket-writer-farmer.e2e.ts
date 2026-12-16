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
 *
 * Results (prompt_results/agent-readiness-v6/spray-ticket-writer-farmer):
 * partially functional; findings 2 high, 5 medium, 4 low - blank tickets book
 * unless the caller opts into strict policy (SP-01), the economic edge is only
 * probabilistic standing (SP-11), wording never reaches drift pricing (SP-02),
 * the stop cutoff is self-declared and unbounded (SP-03), a caller buffer buys
 * drift immunity (SP-04), pause advice encourages raising the cutoff (SP-08),
 * applicator skill does not change execution (SP-10), the read-back is
 * unvalidated (SP-05), mapRef/rateCardId are scoring-only (SP-06), rework hours
 * are dead (SP-07) and the in-flight pause is caller-flag-only (SP-09).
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
      'gap: SP-01 (High) - there is no Ticket composer; the ticket fields are optional flattened inputs under "More arguments", with no completeness meter and no named missing field, and completeness is only consulted when the caller passes ticketPolicy: strict (five precision fields: map reference, buffer, stop rule, rate card, read-back)',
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
      'gap: SP-02 (Medium) - there is no drift-exposure preview, so no estimate label and no completeness-linked band exist; the multiplier (0.5 complete + read-back, 0.75 complete or specific, 1.5 vague, 1) is applied engine-side and never surfaced, and wording never reaches it because instructionText is omitted',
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
      'gap: SP-03/SP-08/SP-09 - there is no stop-rule card and no breach receipt; a worked breach does post 3,000 c (2 h x 1,500) with a spray_drift violation and a SPRAY_STOP_BREACH notice, but the cutoff is caller-declared and unbounded, the pause happens only under the strict flag, the pause message advises raising the cutoff, and no reading, time or charge is shown in the UI',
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
      'gap: SP-05 (Low) - the read-back is a caller confirmed flag with no side-by-side identity and day comparison, and its day/operatorId are persisted but never validated against the spray day or the bound operator',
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
      'gap: SP-01 (High) - there is no instruction grade at all, so the UI neither grades the text nor says it is advisory; the strict gate is opt-in by ticketPolicy, so a blank ticket books and runs like a complete one',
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
      'gap: verify_field already maps coverage_check and spray_card to a spray verification with persisted evidence, but nothing on the spray surface compares planned and applied coverage for the pass, and no link carries the ticket to it',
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
      'gap: there is no composer at all - the field rows print raw field ids, and the ticket is not represented by field, product and day (mapRef and rateCardId are persisted but consumed only by completeness scoring)',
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
      'gap: SP-04 (Medium) - there are no rate, buffer or stop-threshold inputs in a composer, so none can be bounded, unit-labelled, defaulted or sourced; the ticket bufferM is only finite and non-negative and then replaces the label buffer in drift geometry',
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
      'gap: SP-10 (Medium) - there is no composer, so qualification and conditions never sit beside a choice and no rate x acres cost deal is previewed; applicator skill also does not change spray efficacy once certified',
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
      'gap: there is no booking or execution flow on a composer, so no receipt with `Do another` and no breach receipt (reading, time, charge attributed to the pass) exist',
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
      'gap: there is no ticket form, so a blank optional field has no "not set" wording and no drift band exists to carry an estimate label and range - a blank bufferM can read as 0 m',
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
      'gap: SP-01/SP-04 (High/Medium) - no booking can be attempted with a missing buffer, so the field is never named, no higher drift band is priced and no "not set" metres are shown; a caller bufferM could also suppress the drift entirely',
    );
    await expect(office.getByText(/higher drift band/i).first()).toBeVisible();
    await expect(office.getByText(/not set.*m|buffer.*not set/i).first()).toBeVisible();
  });
});
