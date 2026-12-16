import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Strictly crops-only farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the crop desk (field conditions, harvest
 * readiness, storage, pass planner), the farm board field map, the season
 * wizard (plant -> tend -> harvest -> store -> sell), the grain-sale wizard,
 * the storage desk bin strip, suggestion cards, journal and inbox.
 *
 * Analysis (Partially supported): the Crop desk is a deep, honest
 * single-farmer workspace with field stress and risk chips, a rotation verdict,
 * a stone/weed pass planner, harvest readiness with labelled moisture, a bin
 * strip and an estimate-first grain sale wizard, but the "season wizard" is
 * only a two-step field/operation picker, there is no plant -> tend -> harvest
 * -> store -> sell spine, no insurance-deadline step, and the desk is one long
 * stack rather than a hierarchy.
 *
 * Results (prompt_results/agent-readiness-v6/crops-only-farmer): partially
 * functional; findings 0 critical, 2 high, 1 medium, 2 low - the crop loop is
 * real and deeply wired, but F-CRO-01 guards one lot and settles another,
 * F-CRO-02 has the reference crops-only year end near 0.35x opening NAV,
 * F-CRO-03 needs realism_v1 for zone/VRI management and F-CRO-04 derives a
 * sale unit from the first lot.
 */
const prompt = loadPrompt('scenario-prompts/03-crops-only-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Planting shows the window position, soil-temp gate and insurance deadline before committing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    await expect(office.getByRole('button', { name: 'Guided season' })).toBeVisible();
    test.fail(
      true,
      'gap: the season wizard has only Field and Operation steps - it never states the planting-window position, the soil-temperature gate or an insurance deadline before committing',
    );
    await expect(office.getByText(/soil temp|soil temperature/i)).toBeVisible();
    await expect(office.getByText(/insurance deadline/i)).toBeVisible();
  });

  test('A yield loss has a named cause, a magnitude and a suggested response.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Loss explanations are a real card, fed from alerts.
    await expect(office.getByRole('heading', { name: 'Loss explanations' })).toBeVisible();
    test.fail(
      true,
      'gap: loss lines are free alert text with no structured cause, magnitude or suggested response, so a student cannot act on one',
    );
    await expect(office.getByText(/yield loss/i)).toBeVisible();
    await expect(office.getByText(/suggested response|next step/i)).toBeVisible();
  });

  test('Harvest previews moisture, shrink, drying cost and storage risk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Readiness with a labelled moisture gauge is already there.
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the readiness panel shows moisture against the safe-storage band, but no expected shrink, drying cost or storage-risk preview exists before the harvest pass; F-CRO-05 returns the harvest ceiling advisory even for a refused or dropped order',
    );
    await expect(office.getByText(/shrink/i)).toBeVisible();
    await expect(office.getByText(/drying cost/i)).toBeVisible();
  });

  test('A badly stored lot visibly loses value and the bin card explains why.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Storage status' })).toBeVisible();
    test.fail(
      true,
      'gap: the bin strip shows a holding-window or heating badge at most - no value loss is shown and a bin without a moisture reading is dropped entirely, reading as dry rather than unmeasured',
    );
    await expect(office.getByText(/heating|lost value|value lost/i)).toBeVisible();
  });

  test('The sale ticket itemizes every adjustment with estimate versus settled markers.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    test.fail(
      true,
      'gap: the sale wizard closes into the generic action form, so the ticket read before confirming and the receipt after settling are different surfaces - no per-adjustment estimate/settled markers exist; F-CRO-01 lets sell_spot guard one lot and settle another',
    );
    await expect(office.getByText(/settled/i).first()).toBeVisible();
  });

  test('A flowering spray near hives shows the hazard before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Pest & scouting records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the spray flow does not show a pollinator hazard for a flowering crop near hives before confirmation - no spray dialog joins the hive proximity with the flowering stage',
    );
    await expect(office.getByText(/hive|pollinator|bee/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the crop desk; field, lot and outlet choices are pickers labelled with crop, stage and buyer.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: field, lot and outlet choices are not pickers labelled with crop, stage and buyer - records and lots are printed with monospace ids',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/crop/i).first()).toBeVisible();
  });

  test('Every number (seed rate, fertilizer rate, mm irrigated, moisture, bushels, $/bu) is bounded, unit-labelled and defaulted where safe; a missing reading says "not measured" rather than zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: /Bins & dryer/ })).toBeVisible();
    test.fail(
      true,
      'gap: the desk does not publish bounded, unit-labelled crop numbers, and a bin without a moisture reading is omitted instead of saying "not measured"; F-CRO-04 derives the sale unit from the first lot, so a mixed-unit redirect mislabels it',
    );
    await expect(office.getByText(/not measured/i)).toBeVisible();
  });

  test('The sale wizard shows the net and each adjustment before confirm, and every pass or sale ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    // The wizard opens with its lot and channel steps.
    await expect(office.getByRole('heading', { name: /Sell / })).toBeVisible();
    await expect(office.getByRole('list', { name: 'Steps' })).toBeVisible();
    await expect(office.getByText(/1\. Lot/)).toBeVisible();
    test.fail(
      true,
      'gap: the wizard builds a prefill and closes - it shows no net and no per-adjustment preview, and passes and sales end in the generic turn receipt; F-CRO-01 can settle a different lot than the one guarded',
    );
    await expect(office.getByText(/net/i).first()).toBeVisible();
  });

  test('With the sale wizard open: axe is clean for serious/critical violations, the keyboard path reaches every field, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByRole('heading', { name: /Sell / })).toBeVisible();
    await expect(office.getByRole('list', { name: 'Steps' })).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('A test names the story: a spray inside the PHI is refused with the interval, and a sale with a moisture discount itemizes that discount.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: neither the PHI refusal with its interval nor an itemized moisture discount is rendered on the crop desk',
    );
    await expect(office.getByText(/PHI|pre-harvest interval/i)).toBeVisible();
    await expect(office.getByText(/moisture discount/i)).toBeVisible();
  });
});
