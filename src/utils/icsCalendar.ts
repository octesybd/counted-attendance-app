import type { CalendarMeetingBlock, Holiday, LeaveRequest } from '../types';

function escapeIcsText(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function nextDayYmd(ymd: string): string {
  const parts = ymd.split('-').map(Number);
  if (parts.length !== 3) return ymd.replace(/-/g, '');
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + 1));
  return d.toISOString().slice(0, 10).replace(/-/g, '');
}

export function generateHolidaysAndLeavesICS(
  holidays: Holiday[],
  leaves: LeaveRequest[],
  companyName: string,
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Counted by Octesy//Workforce Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`${companyName} Holidays & Leaves`)}`,
  ];

  const stamp = `${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;

  for (const h of holidays) {
    const dtStart = h.date.replace(/-/g, '');
    const dtEnd = nextDayYmd(h.date);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${h.id}@counted.octesy`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${escapeIcsText(`${h.title} (${h.country})`)}`,
      `DESCRIPTION:${escapeIcsText(h.description || 'Declared paid company/public holiday')}`,
      'END:VEVENT',
    );
  }

  for (const lv of leaves) {
    if (lv.status !== 'approved') continue;
    const dtStart = lv.startDate.replace(/-/g, '');
    const dtEnd = nextDayYmd(lv.endDate);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${lv.id}@counted.octesy`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${escapeIcsText(`${lv.userName} - ${lv.leaveType.toUpperCase()} Leave`)}`,
      `DESCRIPTION:${escapeIcsText(lv.reason)}`,
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

function parseIcsTimePair(raw: string): { date: string; time: string } | null {
  const cleaned = raw.trim();
  const dtMatch = cleaned.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/);
  if (dtMatch) {
    return {
      date: `${dtMatch[1]}-${dtMatch[2]}-${dtMatch[3]}`,
      time: `${dtMatch[4]}:${dtMatch[5]}`,
    };
  }
  const dMatch = cleaned.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (dMatch) {
    return {
      date: `${dMatch[1]}-${dMatch[2]}-${dMatch[3]}`,
      time: '10:00',
    };
  }
  return null;
}

export function parseICSMeetings(icsText: string, fallbackDate: string): CalendarMeetingBlock[] {
  const blocks: CalendarMeetingBlock[] = [];
  const rawEvents = icsText.split('BEGIN:VEVENT').slice(1);

  rawEvents.forEach((chunk, index) => {
    const endIdx = chunk.indexOf('END:VEVENT');
    const body = endIdx >= 0 ? chunk.slice(0, endIdx) : chunk;
    const summaryMatch = body.match(/SUMMARY[^:]*:(.+)/i);
    const startMatch = body.match(/DTSTART[^:]*:(.+)/i);
    const endMatch = body.match(/DTEND[^:]*:(.+)/i);

    const title = (summaryMatch?.[1] || `Calendar Meeting #${index + 1}`).trim().replace(/\\,/g, ',');
    const parsedStart = startMatch ? parseIcsTimePair(startMatch[1]) : null;
    const parsedEnd = endMatch ? parseIcsTimePair(endMatch[1]) : null;

    const date = parsedStart?.date || fallbackDate;
    const startTime = parsedStart?.time || '11:00';
    const endTime = parsedEnd?.time || '12:00';

    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    const durationMinutes = Math.max(15, (eh * 60 + em) - (sh * 60 + sm) || 45);

    blocks.push({
      id: `ics_mtg_${Date.now()}_${index}`,
      title,
      date,
      startTime,
      endTime,
      durationMinutes,
      source: 'ics',
    });
  });

  return blocks;
}
