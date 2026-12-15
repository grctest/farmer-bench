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
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the lot table shows moisture and days held, but risk is a set of flags (heating, sample grade, window exceeded) with no single named risk state per bin',
    );
    await expect(
      office.getByRole('region', { name: /^Bin strip$/ }),
    ).toBeVisible();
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
      'gap: no aeration panel shows an estimate of cost and moisture change before a run, nor the settled result after the night',
    );
    await expect(
      office.getByRole('region', { name: /^Aerate panel$/ }),
    ).toBeVisible();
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
      'gap: no prep drawer checks that the bin is empty or previews its cost and spoilage-multiplier effect before posting',
    );
    await expect(
      office.getByRole('region', { name: /^Prep drawer$/ }),
    ).toBeVisible();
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
      'gap: no safety card pairs a failed bin with its spoilage consequence and a single idempotent repair quote',
    );
    await expect(
      office.getByRole('region', { name: /^Safety card$/ }),
    ).toBeVisible();
  });

  test('The delivery ticket itemizes grade, moisture, dockage and fees with estimate/settled markers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no delivery ticket itemizes grade, moisture, dockage and fees with estimate or settled markers',
    );
    await expect(
      office.getByRole('region', { name: /^Delivery ticket$/ }),
    ).toBeVisible();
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
      'gap: the Storage desk prints raw structure and record ids in the open (mono ids on the bin strip and in the records list), with no passport or ticket disclosure',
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
      'gap: no fan-hours, sale-quantity or bait control is rendered on the desk, so none is bounded, unit-labelled or defaulted',
    );
    await expect(
      office.getByRole('region', { name: /^Fan hours$/ }),
    ).toBeVisible();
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
    await expect(
      office.getByRole('region', { name: /^Context beside choice$/ }),
    ).toBeVisible();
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
      'gap: no aeration receipt separates the pre-run estimate from the settled post-night moisture and value lines',
    );
    await expect(
      office.getByRole('region', { name: /^Aeration receipt$/ }),
    ).toBeVisible();
  });
});
