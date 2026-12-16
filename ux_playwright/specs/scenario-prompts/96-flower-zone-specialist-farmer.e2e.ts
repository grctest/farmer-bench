import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Flower-zone specialist farmer (per-zone cuts and lot integrity) - gameplay UX
 * prompt
 *
 * Where it appears (Guided Farm): a Zones desk (or a zones view on the field)
 * with a Zone map of the field split into polygons, a Zone table (id, acres,
 * stand, cut count, grade, lot ids), a Cut board per zone, and a Rollup strip
 * that reconciles zones to the field. Suggestion cards, journal and inbox.
 *
 * Analysis (Partially supported): zones are modelled and the Zone board renders
 * per-zone acres, weight share, strip rows, stage, GDD, quality and nutrient,
 * while zone cuts in the engine mint lots with zone provenance and cut numbers
 * and publish per-zone alerts; but zone creation is a Manual specialist tool,
 * zone scope is typed as free text on the guided forms, the board has no cut
 * counts, grades, lot ids or flower unit, no field rollup reconciliation, no
 * parity view and no zone map.
 *
 * Results (prompt_results/agent-readiness-v6/flower-farmer): partially
 * functional; zoned cuts mint -cutN lots with a cutNumber and one history row
 * per cut, but FL-01 leaves flower economics at estimate/low provenance, FL-05
 * (Low) makes grading the throughput bottleneck, and FL-06 (Low) lets a
 * non-flower line accept a bunch lot.
 */
const prompt = loadPrompt('scenario-prompts/96-flower-zone-specialist-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The zone count stays within the engine's minimum and maximum, and zone acres reconcile to the field.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The zone table is a real surface already.
    await expect(office.getByText('Zone board').first()).toBeVisible();
    test.fail(
      true,
      'gap: zone creation is a Manual specialist tool - no guided setup with the 1-6 count bounds, the 0.01 ac tolerance or a running remaining-acres readout exists; Results stage 5 shows zoned cuts already append one history row per cut',
    );
    await expect(office.getByText(/remaining acres/i).first()).toBeVisible();
    await expect(office.getByRole('spinbutton', { name: /zones/i })).toBeVisible();
  });

  test('Each zone cut produces a positive integer count, a unique lot id and a cut number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the engine mints L-<field>-<zone>-<crop>-Y<year>-cutN on a zone harvest, but there is no per-zone cut board and the zone table shows no cut count, lot id or grade; Results stage 5 verifies the -cutN lot id and cutNumber are minted on the zoned path',
    );
    await expect(office.getByText(/cut number/i).first()).toBeVisible();
    await expect(office.getByText(/Cut \d+ of \d+/i).first()).toBeVisible();
  });

  test('Every lot shows its zone id and cut number on its passport.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the lot passport does carry Zone and Cut rows when a lot exists, but a fresh farm has no lot to open, so the criterion cannot be observed from the Guided Farm; Results stage 5 confirms zoneId and cutNumber are on the wire',
    );
    await expect(office.getByText('Lot passport').first()).toBeVisible();
    await expect(office.getByText('Zone', { exact: true }).first()).toBeVisible();
    await expect(office.getByText('Cut', { exact: true }).first()).toBeVisible();
  });

  test('No flower lot can be converted to or sold as a grain lot, and a bushel fallback is refused.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Market records').first()).toBeVisible();
    test.fail(
      true,
      'gap: the engine refuses a flower lot at a bushel-only outlet, but no flower lot exists in the Guided Farm to attempt it and the refusal is never shown before the form; Results stage 7 verifies the florist channel accepts only flower bunches and ignores caller prices',
    );
    await expect(office.getByText(/bushel fallback/i).first()).toBeVisible();
  });

  test('The rollup strip reconciles zones to the field and shows any difference explicitly.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the board shows a weight share per zone but no stem or bunch rollup line and no difference chip - the zone sum is never reconciled to the field',
    );
    await expect(
      office.getByRole('heading', { name: /Rollup strip/i }),
    ).toBeVisible();
  });

  test('A second cut is available in every zone, with parity or a stated zone-specific cause.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the engine allows repeat cuts per zone, but no parity column compares the second cut with the first or attaches a zone-specific cause; Results stage 5 verifies repeat zone cuts keep minting -cutN lots and history rows',
    );
    await expect(office.getByText(/parity/i).first()).toBeVisible();
  });

  test('Zone alerts name the zone and an action.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board').first()).toBeVisible();
    test.fail(
      true,
      'gap: zoneBriefingAlerts feeds the alert wall with a cause chain, but the Zone board shows no per-row alert naming the zone with an action',
    );
    await expect(office.getByText(/zone alert/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Zone table or Cut board; zones and lots are picked from named rows.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the zone board prints raw field and zone ids in monospace and offers no picker - the guided plant form takes zoneId as free text - and there is no cut board',
    );
    await expect(
      office.getByRole('combobox', { name: /zone/i }),
    ).toBeVisible();
  });

  test('A zone cut is a positive integer, mints a unique lot id carrying the zone and cut number, and its receipt shows the rollup after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board').first()).toBeVisible();
    test.fail(
      true,
      'gap: no zone cut can be made from the desk and no receipt carries the zone id, stems, lot id, cut number or rollup after',
    );
    await expect(office.getByText(/Cut another zone/i).first()).toBeVisible();
  });

  test('The rollup shows a difference as a signed number with a unit, or says "not yet reconciled" - never a silent zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no rollup difference chip at all, so neither a signed number with a unit nor "not yet reconciled" is ever shown',
    );
    await expect(office.getByText(/not yet reconciled/i).first()).toBeVisible();
  });

  test('The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the cut board and its dialog do not exist',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('heading', { name: /Cut board/i }),
    ).toBeVisible();
  });

  test('A test names the lot-integrity rule: a zone flower lot cannot be sold through the grain gate and a duplicate lot id is rejected.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board').first()).toBeVisible();
    test.fail(
      true,
      'gap: no zone flower lot exists, so it cannot be offered to the grain gate, and no duplicate lot id can be attempted; Results stage 7 shows flower bunches settle only through the crop-scoped florist channel, never a grain outlet',
    );
    await expect(office.getByText(/duplicate lot id/i).first()).toBeVisible();
  });

  test('Each stage (orientation, setup, planting, cut counts, units, lots, parity) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board').first()).toBeVisible();
    test.fail(
      true,
      'gap: only the read-only zone board exists - there is no zone setup, per-zone planting, cut board or parity surface with an enabling action',
    );
    await expect(
      office.getByRole('heading', { name: /Cut board/i }),
    ).toBeVisible();
  });
});
