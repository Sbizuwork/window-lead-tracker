import type { Lead } from '@workspace/api-client-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const subject = 'Following up on your windows - NorthStar Windows';
const choiceClass = 'rounded-md border border-border px-3 py-2 text-center text-sm font-semibold';

function ReminderChoice({ href, label }: { href?: string; label: string }) {
  if (!href) {
    return <button type="button" disabled className={`${choiceClass} cursor-not-allowed text-muted-foreground opacity-60`}>{label}</button>;
  }

  return <a href={href} className={`${choiceClass} text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}>{label}</a>;
}

export function LeadReminder({ lead }: { lead: Pick<Lead, 'name' | 'jobType' | 'phone' | 'email'> }) {
  const firstName = lead.name.trim().split(/\s+/)[0];
  const phone = lead.phone?.trim().replace(/[().\s-]/g, '');
  const email = lead.email?.trim();
  const body = encodeURIComponent(
    `Hi ${firstName}, this is NorthStar Windows following up on your ${lead.jobType} windows. Would you like help scheduling your estimate or next step? Thanks!`,
  );

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Remind ${lead.name}`}
          className="relative z-10 min-h-8 rounded-md border border-primary/40 px-2 text-xs font-semibold text-primary transition hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Remind
        </button>
      </PopoverTrigger>
      <PopoverContent aria-label="Follow-up reminder" align="end" sideOffset={6} collisionPadding={12}>
        <div className="grid grid-cols-2 gap-2">
          <ReminderChoice label="Text" href={phone && /^\+?\d+$/.test(phone) ? `sms:${phone}?body=${body}` : undefined} />
          <ReminderChoice label="Email" href={email ? `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}?subject=${encodeURIComponent(subject)}&body=${body}` : undefined} />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Opens your messaging or mail app with a prefilled message - nothing is sent automatically.
        </p>
      </PopoverContent>
    </Popover>
  );
}
