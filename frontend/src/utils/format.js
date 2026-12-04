const currency = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 2 });
const dateFmt = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

export function formatSalary(n) {
  const v = Number(n);
  return Number.isFinite(v) ? currency.format(v) : '—';
}

export function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  return Number.isNaN(date.getTime()) ? '—' : dateFmt.format(date);
}

// yyyy-mm-dd for <input type="date">
export function toDateInput(d) {
  if (!d) return '';
  const date = new Date(d);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

export function fullName(emp) {
  return `${emp.first_name ?? ''} ${emp.last_name ?? ''}`.trim();
}
