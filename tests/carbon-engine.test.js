const { calculateCarbon, CARBON_FACTORS } = require('../carbon-engine');

describe('TerraTrace AI Carbon Engine Tests', () => {
  
  test('Transit emission calculation for gasoline/petrol car', () => {
    // 15 miles * 0.40 kg/mile = 6.0 kg CO2e
    expect(calculateCarbon('transit', 'miles_petrol', 15)).toBe(6.00);
  });

  test('Transit emission calculation for electric vehicle', () => {
    // 20 miles * 0.15 kg/mile = 3.0 kg CO2e
    expect(calculateCarbon('transit', 'miles_ev', 20)).toBe(3.00);
  });

  test('Transit emission calculation for public rail/bus', () => {
    // 50 miles * 0.10 kg/mile = 5.0 kg CO2e
    expect(calculateCarbon('transit', 'miles_transit', 50)).toBe(5.00);
  });

  test('Transit emission calculation for active walking or cycling', () => {
    // 100 miles * 0.0 kg/mile = 0.0 kg CO2e
    expect(calculateCarbon('transit', 'miles_active', 100)).toBe(0.00);
  });

  test('Diet emission calculation for heavy red meat dinner', () => {
    // 3 meals * 3.0 kg/meal = 9.0 kg CO2e
    expect(calculateCarbon('diet', 'meals_heavy_meat', 3)).toBe(9.00);
  });

  test('Diet emission calculation for vegan meals', () => {
    // 5 meals * 0.4 kg/meal = 2.0 kg CO2e
    expect(calculateCarbon('diet', 'meals_vegan', 5)).toBe(2.00);
  });

  test('Utilities emission calculation for grid electricity usage', () => {
    // 200 kWh * 0.45 kg/kWh = 90.0 kg CO2e
    expect(calculateCarbon('utilities', 'kwh', 200)).toBe(90.00);
  });

  test('Shopping emission calculation for purchasing electronics', () => {
    // 2 items * 80.0 kg/item = 160.0 kg CO2e
    expect(calculateCarbon('shopping', 'electronics', 2)).toBe(160.00);
  });

  test('Diet emission calculation for light meat', () => {
    // 2 meals * 1.5 kg/meal = 3.00 kg CO2e
    expect(calculateCarbon('diet', 'meals_light_meat', 2)).toBe(3.00);
  });

  test('Diet emission calculation for vegetarian meals', () => {
    // 4 meals * 0.8 kg/meal = 3.20 kg CO2e
    expect(calculateCarbon('diet', 'meals_vegetarian', 4)).toBe(3.20);
  });

  test('Utilities emission calculation for natural gas (therms)', () => {
    // 10 therms * 5.3 kg/therm = 53.00 kg CO2e
    expect(calculateCarbon('utilities', 'therms', 10)).toBe(53.00);
  });

  test('Shopping emission calculation for clothing', () => {
    // 5 items * 15.0 kg/item = 75.00 kg CO2e
    expect(calculateCarbon('shopping', 'clothing', 5)).toBe(75.00);
  });

  test('Shopping emission calculation for general groceries', () => {
    // 20 items * 5.0 kg/item = 100.00 kg CO2e
    expect(calculateCarbon('shopping', 'general_grocery', 20)).toBe(100.00);
  });

  test('Invalid category selection throws matching exception rules', () => {
    expect(() => {
      calculateCarbon('non_existent_category', 'kwh', 10);
    }).toThrow(/Invalid category/);
  });

  test('Invalid metric/unit type selection throws matching exception rules', () => {
    expect(() => {
      calculateCarbon('transit', 'invalid_unit_type', 10);
    }).toThrow(/unit type/);
  });

  test('Invalid or negative calculation amount throws validation error', () => {
    expect(() => {
      calculateCarbon('transit', 'miles_petrol', -15);
    }).toThrow(/positive numeric value/);
    expect(() => {
      calculateCarbon('transit', 'miles_petrol', 'not-a-number');
    }).toThrow(/positive numeric value/);
  });
});
