import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Sprayers and application - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Equipment desk sprayer tiles, the spray
 * planner (field, product, rate, carrier, tank mix), the label-check card, the
 * weather and drift gauge, the sprayer hygiene desk (register, cleanout,
 * rinsate, pollinator notice), the product store, and the field residue card.
 *
 * Analysis (Partially supported): the sprayer care card is already strong
 * (per-machine tank residue, label pre-flight, stored-product expiry,
 * pollinator notices, legal versus illegal rinsate costs, contamination and
 * boom spills, with honest not-published states), and the spray form plus
 * weather strip cover the basic inputs, but there is no planner that disables
 * illegal or expired products, no drift gauge with buffers and neighbours, no
 * REI/PHI countdown strip, no tank-mix verdict and no resistance record.
 *
 * Results (prompt_results/consequences/equipment/03-sprayers-and-application):
 * overall Partially functional; gates 4 PASS, 5/7/8/9/10 PARTIAL, 1/2/6 FAIL
 * for the boom spill and the residue refusal at outlets; findings 2 high
 * (P3-01 residue refusal unconsumed, P3-02 boom-spill seam unreachable),
 * 6 medium, 2 low.
 */
const prompt = loadPrompt('consequences/equipment/03-sprayers-and-application.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The label, REI and PHI gates are shown in plain language before dispatch, and a violation names the crop, stage and product.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care')).toBeVisible();
    // No sprayer starts registered: the card is an honest invitation, not a
    // blank panel.
    await expect(
      office
        .getByText(/No sprayer registered yet/)
        .or(office.getByRole('region', { name: 'Label pre-flight' }))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the pre-flight names label block reasons but no REI or PHI dates or countdowns are stated before dispatch, it covers only the first field, and no violation names the crop, stage and product together (report; V5 proves the label gate refuses at booking, but P3-03: a never-calibrated sprayer skips the over-apply notice)',
    );
    await expect(office.getByText(/re-entry/i).first()).toBeVisible();
    await expect(office.getByText(/earliest sale/i).first()).toBeVisible();
  });

  test('Contamination is tracked per sprayer and per field, and cleaning one does not clear another.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care')).toBeVisible();
    await expect(
      office
        .getByText(/No sprayer registered yet/)
        .or(office.getByRole('region', { name: 'Contamination' }))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: residue is tracked per registered machine, but no surface states in words that a cleanout leaves the sibling sprayer or the contaminated field untouched (report; V14 proves cleanSprayer clears only the named machine, gate 3 keeps the field maximum from the remaining machines)',
    );
    await expect(office.getByText(/cleans this machine only/i)).toBeVisible();
    await expect(office.getByText(/other sprayer|sibling/i).first()).toBeVisible();
  });

  test('Drift, buffer and neighbour exposure are visible before the pass and the complaint persists after it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care')).toBeVisible();
    // Pollinator notices are the only neighbour-facing surface the card ships.
    await expect(
      office
        .getByText(/No sprayer registered yet/)
        .or(office.getByRole('region', { name: 'Pollinator notices' }))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no drift gauge with a numeric readout, buffer distance or sensitive neighbour, water and pollinator icons, and no drift complaint record persists after a pass; wind is one warning line on the machine dossier (report; V6 proves the complaint reaches neighbour standing engine-side)',
    );
    await expect(office.getByText(/drift gauge/i).first()).toBeVisible();
    await expect(office.getByText(/buffer/i).first()).toBeVisible();
  });

  test('Rinsate disposal posts a waste fee once and keeps the record.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care')).toBeVisible();
    await expect(
      office
        .getByText(/No sprayer registered yet/)
        .or(office.getByRole('region', { name: 'Rinsate disposal' }))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no sprayer is registered at the start, so the rinsate drawer is unreachable; once registered the card quotes legal disposal and the illegal-dump fine, but keeps no per-record receipt proving the waste fee posted once (report; V15 proves the RINSE-<year>-<day>-<machine> id is idempotent)',
    );
    await expect(office.getByText(/Legal disposal costs/)).toBeVisible();
    await expect(office.getByText(/No rinsate disposal record yet\.|cost \$/).first()).toBeVisible();
  });

  test('Contaminated output is refused or discounted consistently at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the price board lists outlets and prices but carries no residue refusal or discount consistently across every outlet; the sale gate lives in the grain wizard (report; P3-01: sprayResidueRefusal is consumed by no outlet, so residue-stamped grain sells normally)',
    );
    await expect(office.getByText(/every outlet/i).first()).toBeVisible();
    await expect(
      office.getByText(/residue refusal|refused for residue/i).first(),
    ).toBeVisible();
  });

  test('Product and field are pickers; an illegal or expired product is disabled with the crop, stage or date reason visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care')).toBeVisible();
    await expect(
      office
        .getByText(/No sprayer registered yet/)
        .or(office.getByRole('region', { name: 'Stored pesticide' }))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stored product rows can show an expiry badge, but there is no product picker in a spray planner and nothing is disabled with a crop, stage or date reason before submission (report; P3-06: applied expiry is only a lot-id substring, not persisted lot truth)',
    );
    await expect(office.getByText(/label rate/i).first()).toBeVisible();
  });

  test('Rate is bounded to the label range and defaults inside it, carrier defaults from the tank, and the planner shows product needed against the store.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care')).toBeVisible();
    await expect(
      office
        .getByText(/No sprayer registered yet/)
        .or(office.getByRole('region', { name: 'Stored pesticide' }))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: rate_l_ac has a minimum of 0 only - no label range, no carrier default from the tank and no product-needed-versus-store line exists in the UI (report; gate 3 bounds over-apply at UNCALIBRATED_SPRAY_OVERAPPLY_PCT = 15% and overlap waste at 7.5%)',
    );
    await expect(office.getByText(/carrier/i).first()).toBeVisible();
  });

  test('The planner shows efficacy, drift, REI/PHI and cost before confirm, and the receipt repeats them with the settled product delta.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care')).toBeVisible();
    await expect(
      office
        .getByText(/No sprayer registered yet/)
        .or(office.getByRole('region', { name: 'Registered sprayers' }))
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no spray planner preview combines efficacy, drift, REI/PHI and cost, and no receipt repeats them with a settled product delta; the engine dry run is the only preview (report; gate 2 settles REI, plant-back, carryover and residue on completion)',
    );
    await expect(office.getByText(/REI\/PHI/i).first()).toBeVisible();
  });

  test('The planner and cleanout dialog fit 360 px without horizontal overflow; axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care')).toBeVisible();
    // The card as shipped must be clean and fit a phone width.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no spray planner and no cleanout dialog, and no drift gauge or label-rate gate is rendered to test',
    );
    await expect(office.getByText(/drift gauge/i).first()).toBeVisible();
  });

  test("Cleaning one sprayer leaves another sprayer's residue visible.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care')).toBeVisible();
    test.fail(
      true,
      "gap: the card tracks residue per registered machine, but no second sprayer is ever registered and nothing demonstrates that a cleanout on one leaves another sprayer's residue on screen (report; V14 passes cleanSprayer isolation, but P3-04: an unclean override rewrites the residue record and erases the prior mode)",
    );
    await expect(office.getByText(/another sprayer/i).first()).toBeVisible();
  });
});
