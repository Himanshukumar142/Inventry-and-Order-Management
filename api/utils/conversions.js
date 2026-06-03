import Decimal from 'decimal.js';

export const UNIT_GROUPS = {
  WEIGHT: ['g', 'kg'],
  VOLUME: ['mL', 'L'],
  COUNT: ['items']
};

export const UNIT_CONVERSIONS = {
  'g': { 'g': 1, 'kg': 0.001 },
  'kg': { 'g': 1000, 'kg': 1 },
  'mL': { 'mL': 1, 'L': 0.001 },
  'L': { 'mL': 1000, 'L': 1 },
  'items': { 'items': 1 }
};

export function getDimensionForUnit(unit) {
  if (UNIT_GROUPS.WEIGHT.includes(unit)) return 'WEIGHT';
  if (UNIT_GROUPS.VOLUME.includes(unit)) return 'VOLUME';
  if (UNIT_GROUPS.COUNT.includes(unit)) return 'COUNT';
  return null;
}

export function areUnitsCompatible(unitA, unitB) {
  const dimA = getDimensionForUnit(unitA);
  const dimB = getDimensionForUnit(unitB);
  return dimA !== null && dimA === dimB;
}

export function convertQuantity(quantity, fromUnit, toUnit) {
  if (!areUnitsCompatible(fromUnit, toUnit)) {
    throw new Error(`Incompatible units: cannot convert ${fromUnit} to ${toUnit}`);
  }
  const factor = new Decimal(UNIT_CONVERSIONS[fromUnit][toUnit]);
  return new Decimal(quantity).mul(factor);
}
