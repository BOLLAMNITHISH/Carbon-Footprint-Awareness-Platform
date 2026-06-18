/**
 * TerraTrace AI - Core Carbon Calculation Engine
 * Uses regional emission factors derived from EPA and IPCC Scope 3 guidelines.
 */
"use strict";

const CARBON_FACTORS = {
  transit: {
    miles_petrol: 0.40,
    miles_ev: 0.15,
    miles_transit: 0.10,
    miles_active: 0.0
  },
  diet: {
    meals_heavy_meat: 3.0,
    meals_light_meat: 1.5,
    meals_vegetarian: 0.8,
    meals_vegan: 0.4
  },
  utilities: {
    kwh: 0.45,
    therms: 5.3
  },
  shopping: {
    clothing: 15.0,
    electronics: 80.0,
    general_grocery: 5.0
  }
};

/**
 * Calculates CO2e emissions in kilograms.
 * @param {string} category 
 * @param {string} unitType 
 * @param {number} amount 
 * @returns {number} carbonValueKg
 */
function calculateCarbon(category, unitType, amount) {
  const group = CARBON_FACTORS[category];
  if (!group || group[unitType] === undefined) {
    throw new Error(`Invalid category (${category}) or unit type (${unitType}) specified.`);
  }
  const numericAmount = parseFloat(amount);
  if (isNaN(numericAmount) || numericAmount < 0) {
    throw new Error("Emissions calculation amount must be a positive numeric value.");
  }
  return parseFloat((numericAmount * group[unitType]).toFixed(2));
}

// Module export for Node testing environment, browser fallback
if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
  module.exports = { CARBON_FACTORS, calculateCarbon };
} else {
  window.CARBON_ENGINE = { CARBON_FACTORS, calculateCarbon };
}
