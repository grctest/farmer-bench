import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../../support/probes.ts';

/**
 * Grain trucks and hauling - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Equipment desk truck tiles, the hauling
 * planner (source lot, destination, truck, driver), the load-gate card with
 * payload and axle limits, the delivery board (booked, in transit, received),
 * the elevator receipt, and the lot provenance card.
 *
 * Analysis (Partially supported): Settlement runs a real Book -> Haul ->
 * Settle chain with a priced ticket preview, a mixing warning and a receiving
 * board, but the truck itself is only a fleet row, the load gate (payload, GVW,
 * axle, CDL, frost) is invisible until the engine refuses, and there is no
 * delivery board, received-lot receipt or provenance card.
 *
 * Results (prompt_results/consequences/equipment/05-grain-trucks-and-hauling):
 * overall Partially functional; gates 4 PASS, 5/7/8/9/10 PARTIAL, 1/2/6 FAIL
 * for the haul spill and trailer-bed seams; findings 1 high (P5-01 haul-spill
 * writer missing), 4 medium, 1 low.
 */
const prompt = loadPrompt('consequences/equipment/05-grain-trucks-and-hauling.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An over-limit load is refused before dispatch with the limit and the load shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /Guided haul & settle/ }).click();
    // The wizard is real, but it is a lot/delivery launcher with a free
    // quantity field - no load gate.
    await expect(page.getByText('Haul & settle').first()).toBeVisible();
    await expect(page.getByLabel('Quantity to deliver')).toBeVisible();
    test.fail(
      true,
      'gap: the wizard never shows payload against 25 short tons, GVW, axle weights, CDL or spring frost, although the engine gate refuses all of them (crop-haul.ts:391-465); MachineView projects no payload or axle (report; V3/V4 prove PAYLOAD_EXCEEDED, GVW_BREACH and SPRING_FROST_AXLE_LIMIT refuse engine-side)',
    );
    await expect(page.getByText(/short tons/i).first()).toBeVisible();
  });

  test('Double-booking the same truck slot is refused with the existing booking named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Settlement destinations' }),
    ).toBeVisible();
    await expect(office.getByText('Delivery queue')).toBeVisible();
    test.fail(
      true,
      'gap: delivery bookings are readable but not tied to a truck id, so a double booking can neither be seen nor refused, and no existing booking is named (report; V6 proves TRUCK_ALREADY_BOUND refuses a second bind engine-side)',
    );
    await expect(office.getByText(/existing booking/i).first()).toBeVisible();
  });

  test('The elevator receipt links the source lot to the received lot and posts the handling fee once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delivery queue')).toBeVisible();
    await expect(
      office.getByText(/No delivery bookings on file\.|delivery/i).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the received lot id exists in the engine (L-...-ELEV) but no view shows it - SettlementReceiptView has only ticket, lot, day and net - so the source -> received link and the once-only handling fee cannot be verified (report; V9/V10/V11 prove the deterministic receipt id, the once-only 3c/bu fee and carried provenance)',
    );
    await expect(office.getByText(/received lot/i).first()).toBeVisible();
    await expect(office.getByText(/handling fee/i).first()).toBeVisible();
  });

  test('Wet holding and contamination follow the lot into every buyer.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Inventory' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the price board quotes buyers per lot but carries no wet-holding clock or contamination flag into the buyer decision (report; gate 8 keeps the pest gate live at haul completion, but P5-02 leaves trailer carryover unreachable)',
    );
    await expect(office.getByText(/wet holding/i).first()).toBeVisible();
  });

  test("One truck's breakdown visibly pauses the combine.", async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine .*Truck/i })
      .first()
      .click();
    await expect(
      office.getByRole('region', { name: 'Repair and resume' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Booking board' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: a truck's repair state is shown on its own card, but nothing binds it to the combine across desks, so no paused combine is shown anywhere (report; gate 4 proves a broken truck pauses its haul order and holds the shared slot engine-side)",
    );
    await expect(office.getByText(/pauses the combine/i).first()).toBeVisible();
  });

  test('No raw lot id, tool name or JSON appears on a player surface; the source and received lot ids show only where they disambiguate, with a human label beside them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Settlement destinations' }),
    ).toBeVisible();
    // The surface reads as plain language - no JSON, no advertised tool name.
    await plainLanguage(page);
    test.fail(
      true,
      'gap: lot rows lead with a raw mono lot id, and the source/received lot pair is never presented with a human label beside it',
    );
    await expect(office.getByText(/received lot/i).first()).toBeVisible();
  });

  test('Load tonnes, fuel litres and distance are bounded, unit-labelled and defaulted to the legal payload; an unpublished value reads "not published", not 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /Guided haul & settle/ }).click();
    const quantity = page.getByLabel('Quantity to deliver');
    await expect(quantity).toBeVisible();
    test.fail(
      true,
      'gap: the only input is a free quantity - there is no legal-payload default, no fuel or distance field with units, and no "not published" state because no limit is published (report; gate 3 caps the payload at 25 t = 892 bu, and P5-04 says the gate uses one 56 lb/bu weight for every crop, so a wheat load is understated at ~26.8 short tons)',
    );
    await expect(page.getByText(/legal payload/i).first()).toBeVisible();
  });

  test('The load dialog shows the deal (tonnes, fuel, round cost, cash before → after, axle margin) before Confirm, and ends in a receipt with "Do another".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /Guided haul & settle/ }).click();
    await expect(page.getByText('Haul & settle').first()).toBeVisible();
    test.fail(
      true,
      'gap: the wizard previews quantity x net quote minus handling only - no tonnes, fuel, round cost, cash before -> after or axle margin - and no in-dialog receipt offers "Do another" (report; P5-03: freight posts at booking and is not reversed on refusal or cancellation)',
    );
    await expect(page.getByText(/axle margin/i).first()).toBeVisible();
  });

  test('The hauling planner is 360 px overflow-free and axe serious/critical clean, with the refusal verdict named in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Settlement destinations' }),
    ).toBeVisible();
    // The Settlement surface as shipped must be clean and fit a phone width.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no refusal verdict is named in words - the load gate is not shown at all, let alone as a sentence',
    );
    await expect(office.getByText(/over-limit/i).first()).toBeVisible();
  });
});
