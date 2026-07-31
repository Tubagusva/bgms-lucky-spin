import { formatDateTime } from '@/lib/format';
import type { SpinResult } from '@/types';

/** RFC-4180-ish escaping: wrap in quotes, double any inner quote. */
function cell(value: string | number | boolean | null | undefined): string {
  const text = value === null || value === undefined ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

const HEADERS = [
  'Claim Code',
  'Participant Name',
  'Reference',
  'Prize',
  'T-Shirt Size',
  'Spin Time',
  'Claimed',
  'Claim Time',
  'Status',
];

export function resultsToCsv(results: SpinResult[]): string {
  const rows = results.map((r) =>
    [
      r.claimCode,
      r.participantName,
      r.participantReference ?? '',
      r.prize,
      r.tshirtSize ?? '',
      formatDateTime(r.spinTimestamp),
      r.claimed ? 'YES' : 'NO',
      formatDateTime(r.claimedTimestamp),
      r.voided ? 'VOIDED' : 'VALID',
    ]
      .map(cell)
      .join(','),
  );

  // BOM keeps Excel happy with UTF-8 names.
  return `﻿${HEADERS.map(cell).join(',')}\n${rows.join('\n')}`;
}

export function downloadCsv(results: SpinResult[], filename = 'bgms-lucky-spin-winners.csv') {
  const blob = new Blob([resultsToCsv(results)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
