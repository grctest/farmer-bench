import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Bin-and-silo steward farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Storage desk with a bin strip; a lot
 * passport per bin; an Aerate panel; a Prep drawer; a Safety card (heating,
 * mycotoxin, failed asset); a Delivery wizard; suggestion cards ("Bin 2 has
 * been wet for 5 days"); journal and inbox.
 *
 * Analysis (Partially supported): the Storage desk lists structures with
 * capacity and named risk states, opens lot passports with moisture, heating
 * and wet-holding flags, shows storage guidance and offers prep/repair quick
 * actions, the sale wizard gates moisture with an itemized estimate, and the
 * Settlement desk reconciles tickets; but there is no bin strip with risk
 * badges, no Aerate panel separating estimate from settled, no Safety card, no
 * Prep drawer, and no delivery wizard comparing outlets line by line.
 */
const prompt = loadPrompt('scenario-prompts/42-bin-silo-steward-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every bin shows moisture, days held and a named risk state, not just a colour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Structures carry a capacity and a named status, and lots show moisture
    // and risk words with their wet hours.
    await expect(office.getByText('Storage status').first()).toBeVisible();
    const moisture = office.getByText(/moisture/i).first();
    if (await moisture.isVisible().catch(() => false)) {
      await expect(moisture).toBeVisible();
    }
    test.fail(
      true,
      'gap: the lot table shows moisture and days held, but risk is a set of flags (heating, sample grade, window exceeded) with no single named risk state per bin, and there is no bin strip',
    );
    const strip = office.getByRole('region', { name: 'Bin strip' });
    await expect(strip).toBeVisible();
    await expect(strip.getByText(/watch|heating|failed|ok/i).first()).toBeVisible();
  });

  test('Aeration shows cost and expected change as an estimate before running, and the settled result after the night.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no aeration panel shows an estimate of cost and moisture change before a run, nor the settled result after the night - aerate is one of up to 14 generic quick actions with a target-moisture field only',
    );
    const aerate = office.getByRole('region', { name: 'Aerate panel' });
    await expect(aerate).toBeVisible();
    await expect(aerate.getByText(/estimate/i).first()).toBeVisible();
    await expect(aerate.getByText(/fan hours/i)).toBeVisible();
    await expect(aerate.getByText(/energy cost/i)).toBeVisible();
    await expect(aerate.getByText(/settled/i).first()).toBeVisible();
  });

  test('Prep requires an empty bin and shows its cost and effect before posting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no prep drawer checks that the bin is empty or previews its cost and spoilage-multiplier effect before posting - only a prep freshness chip and a quick action exist',
    );
    const prep = office.getByRole('region', { name: 'Prep drawer' });
    await expect(prep).toBeVisible();
    await expect(prep.getByText(/\$\d/).first()).toBeVisible();
    await expect(prep.getByText(/multiplier/i).first()).toBeVisible();
    await expect(prep.getByText(/empty/i).first()).toBeVisible();
  });

  test('A failed bin shows the spoilage consequence and one repair quote.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no safety card pairs a failed bin with its spoilage consequence and a single idempotent repair quote - heating risk is only a hint line',
    );
    const safety = office.getByRole('region', { name: 'Safety card' });
    await expect(safety).toBeVisible();
    await expect(safety.getByText(/spoilage/i)).toBeVisible();
    await expect(safety.getByText(/repair quote/i)).toBeVisible();
  });

  test('The delivery ticket itemizes grade, moisture, dockage and fees with estimate/settled markers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    // The sale wizard does itemize the estimate and says it is one...
    const estimateNote = office.getByText(/Estimate only/);
    if (await estimateNote.isVisible().catch(() => false)) {
      await expect(estimateNote).toBeVisible();
    }
    test.fail(
      true,
      'gap: no delivery ticket itemizes grade, moisture, dockage and fees with estimate or settled markers per line, and no outlet comparison table exists - the whole ticket is labelled "Estimate only"',
    );
    const ticket = office.getByRole('region', { name: 'Delivery ticket' });
    await expect(ticket).toBeVisible();
    for (const line of ['Grade', 'Moisture', 'Dockage', 'Fees', 'Net']) {
      await expect(ticket.getByText(line).first()).toBeVisible();
    }
    await expect(ticket.getByText(/\(estimate\)|\(settled\)/i).first()).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the bin strip, passport or ticket; bins, lots and outlets are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Storage desk prints raw structure and record ids in the open (mono ids on the bin list and in the records list), with no passport or ticket disclosure',
    );
    await noEngineIds(page);
  });

  test('Fan hours, sale quantity and bait are bounded, unit-labelled and defaulted; an over-capacity or over-limit value explains itself at the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no fan-hours, sale-quantity or bait control is rendered on the desk, so none is bounded, unit-labelled or defaulted, and an over-capacity value has nothing to explain itself against',
    );
    const fan = office.getByRole('spinbutton', { name: /fan hours/i });
    await expect(fan).toBeVisible();
    await expect(fan).toHaveAttribute('max');
    await expect(office.getByText(/^h$|hours/i).first()).toBeVisible();
  });

  test('Moisture, days held, risk state and outlet limits sit beside the choice, and holding value is visually distinct from the settled ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no sale choice carries moisture, days held, risk state and outlet limits beside it, and holding value is not labelled apart from the settled ticket',
    );
    const beside = office.getByRole('region', { name: 'Context beside choice' });
    await expect(beside).toBeVisible();
    await expect(beside.getByText(/moisture/i)).toBeVisible();
    await expect(beside.getByText(/days held/i)).toBeVisible();
    await expect(beside.getByText(/outlet limit/i)).toBeVisible();
    await expect(beside.getByText(/holding value/i)).toBeVisible();
  });

  test('An action ends in an in-dialog receipt, and a test names it: aerating a lot moves the estimate, and the night posts a separate settled moisture and value line.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no aeration receipt separates the pre-run estimate from the settled post-night moisture and value lines - the generic receipt keeps only money lines',
    );
    const receipt = office.getByRole('region', { name: 'Aeration receipt' });
    await expect(receipt).toBeVisible();
    await expect(receipt.getByText(/estimate/i).first()).toBeVisible();
    await expect(receipt.getByText(/settled/i).first()).toBeVisible();
    await expect(receipt.getByText(/moisture/i).first()).toBeVisible();
    await expect(receipt.getByText(/value/i).first()).toBeVisible();
  });
});
