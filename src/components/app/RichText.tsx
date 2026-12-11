import { Fragment, type ReactNode } from "react";

function renderInlineBold(text: string): ReactNode[] {
  const segments = text.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((segment, index) => {
    if (segment.startsWith("**") && segment.endsWith("**") && segment.length > 4) {
      return (
        <strong key={index} style={{ color: "var(--cafe)", fontWeight: 600 }}>
          {segment.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={index}>{segment}</Fragment>;
  });
}

interface RichTextProps {
  content: string;
}

/**
 * Renders safe structured text supporting `## ` subheadings, `- ` bullet lists,
 * and `**bold**` inline emphasis without using dangerouslySetInnerHTML.
 */
export function RichText({ content }: RichTextProps) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul
        key={`${keyPrefix}-ul`}
        className="my-3 list-disc space-y-2 pl-6"
        style={{ color: "var(--cafe-muted)" }}
      >
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineBold(item)}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`empty-${index}`);
      return;
    }

    if (line.startsWith("## ")) {
      flushList(`h2-${index}`);
      blocks.push(
        <h2
          key={`h2-${index}`}
          className="mt-6 mb-2 text-xl font-bold"
          style={{ color: "var(--cafe)" }}
        >
          {renderInlineBold(line.slice(3).trim())}
        </h2>,
      );
      return;
    }

    if (line.startsWith("- ")) {
      listItems.push(line.slice(2).trim());
      return;
    }

    flushList(`p-${index}`);
    blocks.push(
      <p key={`p-${index}`} className="my-3 leading-relaxed" style={{ color: "var(--cafe-muted)" }}>
        {renderInlineBold(line)}
      </p>,
    );
  });

  flushList("end");

  return <div className="space-y-1 text-[0.98rem]">{blocks}</div>;
}
