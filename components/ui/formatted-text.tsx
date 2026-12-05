import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * Shows admin-written text (book and bundle descriptions) with simple
 * formatting, without ever rendering it as HTML:
 *   - a blank line starts a new paragraph, a single line break stays a break
 *   - lines starting with "- ", "• " or "* " become a bulleted list
 *   - **bold** and *italic* are honoured
 */
export function FormattedText({
  text,
  className,
  paragraphClassName,
}: {
  text: string;
  className?: string;
  paragraphClassName?: string;
}) {
  const blocks = text.replace(/\r\n/g, "\n").trim().split(/\n\s*\n/);
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {blocks.map((block, index) => {
        const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
        const bullet = /^([-•*])\s+/;
        const items = lines.filter((line) => bullet.test(line));
        if (items.length > 0 && items.length === lines.length) {
          return (
            <ul key={index} className="flex list-disc flex-col gap-1 pl-5 marker:text-sage-600">
              {items.map((item, i) => (
                <li key={i}>{inline(item.replace(bullet, ""))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className={paragraphClassName}>
            {lines.map((line, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {inline(line)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/** **bold** and *italic*, as plain React text (never HTML). */
function inline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(
      match[1] != null ? (
        <strong key={match.index} className="font-semibold text-ink-700">
          {match[1]}
        </strong>
      ) : (
        <em key={match.index}>{match[2]}</em>
      )
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
