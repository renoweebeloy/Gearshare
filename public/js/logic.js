// Pure business logic & Intl formatting module — NO DOM CODE ALLOWED

const phpFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const dateFormatter = new Intl.DateTimeFormat('en-PH', {
  year: 'numeric',
  month: 'short',
  day: 'numeric'
});

export function formatPHP(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) {
    throw new Error('Amount must be a valid finite number.');
  }
  return phpFormatter.format(num);
}

export function formatDate(dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid date provided.');
  }
  return dateFormatter.format(date);
}

/**
 * Pure function: calculates rental subtotal, deposit, late penalty (25%/day), and totals.
 */
export function computeRentalBreakdown({
  dailyRate,
  rentalDays,
  deposit,
  lateDays = 0,
  latePenaltyPct = 0.25
}) {
  const rate = Number(dailyRate);
  const days = Number(rentalDays);
  const dep = Number(deposit);
  const late = Number(lateDays);

  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error('Daily rate must be a number greater than ₱0.');
  }
  if (!Number.isInteger(days) || days < 1 || days > 30) {
    throw new Error('Rental duration must be a whole number between 1 and 30 days.');
  }
  if (!Number.isFinite(dep) || dep < 0) {
    throw new Error('Refundable deposit cannot be negative.');
  }
  if (!Number.isInteger(late) || late < 0) {
    throw new Error('Late days must be a whole number (0 or higher).');
  }

  const baseCost = Number((rate * days).toFixed(2));
  const latePenalty = Number((late * rate * latePenaltyPct).toFixed(2));
  const totalUpfront = Number((baseCost + dep).toFixed(2));
  const netRefundableDeposit = Number(Math.max(0, dep - latePenalty).toFixed(2));
  const grandTotal = Number((baseCost + latePenalty).toFixed(2));

  return {
    baseCost,
    deposit: dep,
    latePenalty,
    totalUpfront,
    netRefundableDeposit,
    grandTotal
  };
}

/**
 * Pure function: computes expected return date (YYYY-MM-DD) from start date + rental days.
 */
export function computeReturnDate(startDateStr, rentalDays) {
  const days = Number(rentalDays);
  const start = new Date(startDateStr);

  if (Number.isNaN(start.getTime())) {
    throw new Error('Start date must be a valid date.');
  }
  if (!Number.isInteger(days) || days < 1) {
    throw new Error('Rental days must be an integer of at least 1.');
  }

  const returnDate = new Date(start);
  returnDate.setDate(returnDate.getDate() + days);
  return returnDate.toISOString().split('T')[0];
}

/**
 * Pure function: validates and normalizes gear form input.
 */
export function validateGearInput({
  title,
  category,
  dailyRate,
  deposit,
  condition,
  availableFrom,
  description = ''
}) {
  const cleanTitle = String(title ?? '').trim();
  const cleanCategory = String(category ?? '').trim();
  const cleanCondition = String(condition ?? '').trim();
  const rateNum = Number(dailyRate);
  const depositNum = Number(deposit);

  if (cleanTitle.length < 3) {
    throw new Error('Equipment title must be at least 3 characters long.');
  }
  if (!cleanCategory) {
    throw new Error('Please select a valid equipment category.');
  }
  if (!Number.isFinite(rateNum) || rateNum <= 0) {
    throw new Error('Daily rate must be a valid number greater than ₱0.');
  }
  if (!Number.isFinite(depositNum) || depositNum < 0) {
    throw new Error('Refundable deposit must be ₱0 or higher.');
  }
  if (!cleanCondition) {
    throw new Error('Please select the item condition.');
  }
  if (!availableFrom || Number.isNaN(new Date(availableFrom).getTime())) {
    throw new Error('Please provide a valid availability date.');
  }

  return {
    title: cleanTitle,
    category: cleanCategory,
    dailyRate: Number(rateNum.toFixed(2)),
    deposit: Number(depositNum.toFixed(2)),
    condition: cleanCondition,
    availableFrom,
    description: String(description ?? '').trim()
  };
}
