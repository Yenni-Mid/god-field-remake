import type { CardType, DiseaseStage, Element, TacticalStatus } from "../../engine/types";

interface IconProps {
  size?: number;
  className?: string;
}

function Svg({
  size = 16,
  className,
  children,
  viewBox = "0 0 24 24"
}: IconProps & { children: React.ReactNode; viewBox?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function HeartIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        fill="currentColor"
        stroke="none"
        d="M12 20.4c-.3 0-.6-.1-.8-.3-3.9-3.3-7.7-6.6-7.7-10.3C3.5 6.8 5.8 4.5 8.6 4.5c1.6 0 2.7.8 3.4 1.9.7-1.1 1.8-1.9 3.4-1.9 2.8 0 5.1 2.3 5.1 5.3 0 3.7-3.8 7-7.7 10.3-.2.2-.5.3-.8.3Z"
      />
    </Svg>
  );
}

export function ManaIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path
        fill="currentColor"
        stroke="none"
        d="M12 2.5C8.5 7.5 5.5 11.1 5.5 14.8a6.5 6.5 0 0 0 13 0c0-3.7-3-7.3-6.5-12.3Z"
      />
    </Svg>
  );
}

export function YenIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 7.5 12 12l3.5-4.5M12 12v5.5M9 12.5h6M9 15h6" />
    </Svg>
  );
}

export function CardsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="7" y="4" width="12" height="16" rx="2" />
      <path d="M5 7H4a1 1 0 0 0-1 1v11a2 2 0 0 0 2 2h10" />
    </Svg>
  );
}

export function SwordsIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M14.5 4.5 20 4l-.5 5.5L9 20l-4-4L14.5 4.5Z" />
      <path d="m12 7 5 5M5 19l-2 2M7 13l4 4" />
    </Svg>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3 4.5 6v5.8c0 4.5 3.1 7.9 7.5 9.2 4.4-1.3 7.5-4.7 7.5-9.2V6L12 3Z" />
      <path d="M12 7.5v9M8.5 11.5h7" opacity="0.65" />
    </Svg>
  );
}

export function SparklesIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" />
      <path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />
    </Svg>
  );
}

export function FlaskIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9 3h6M10 3v5.5L5.2 17a2.6 2.6 0 0 0 2.3 3.9h9a2.6 2.6 0 0 0 2.3-3.9L14 8.5V3" />
      <path d="M7.5 14.5h9" opacity="0.7" />
    </Svg>
  );
}

export function ScalesIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 4v16M7 20h10M4 8h16" />
      <path d="M6 8l-2.5 5.5a3 3 0 0 0 5 0L6 8ZM18 8l-2.5 5.5a3 3 0 0 0 5 0L18 8Z" />
    </Svg>
  );
}

export function CrownIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="m3 18 2-11 4.5 5L12 5l2.5 7L19 7l2 11H3Z" />
    </Svg>
  );
}

export function BotIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="4" y="7" width="16" height="12" rx="3" />
      <path d="M12 3v4M9 12h.01M15 12h.01M9 16h6" />
    </Svg>
  );
}

export function SkullIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3a7 7 0 0 0-7 7c0 2.6 1.4 4.9 3.5 6.1V19a1 1 0 0 0 1 1h5a1 1 0 0 0 1-1v-2.9C17.6 14.9 19 12.6 19 10a7 7 0 0 0-7-7Z" />
      <circle cx="9.5" cy="10.5" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="10.5" r="1.3" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function SoundIcon({ muted, ...props }: IconProps & { muted: boolean }) {
  return (
    <Svg {...props}>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      {muted ? (
        <path d="m16 9 5 6M21 9l-5 6" />
      ) : (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
        </>
      )}
    </Svg>
  );
}

export function HelpIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.3a2.6 2.6 0 1 1 3.7 2.4c-.9.4-1.2 1-1.2 1.8v.5M12 17h.01" />
    </Svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h9a1 1 0 0 1 1 1v1" />
    </Svg>
  );
}

export function PrayIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3v3M5.6 5.6l2.1 2.1M18.4 5.6l-2.1 2.1" />
      <path d="M12 20c-3.5-2.5-6-5.2-6-8.2 0-1.3.7-2.4 1.8-2.8L12 12l4.2-3c1.1.4 1.8 1.5 1.8 2.8 0 3-2.5 5.7-6 8.2Z" />
    </Svg>
  );
}

export function MirrorIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <ellipse cx="12" cy="10" rx="6" ry="7.5" />
      <path d="M12 17.5V22M9 22h6M9.5 6.5l5 5M14.5 6.5l-1.5 1.5" />
    </Svg>
  );
}

export function ElementIcon({ element, ...props }: IconProps & { element: Element }) {
  switch (element) {
    case "fire":
      return (
        <Svg {...props}>
          <path
            fill="currentColor"
            stroke="none"
            d="M12.7 2.4c.5 3.1-1.3 4.8-2.5 6.3-1.1 1.4-1.7 2.7-1.7 4a3.5 3.5 0 0 0 7 0c0-1-.3-1.9-.9-2.8 2.1 1.3 3.4 3.4 3.4 5.8a6 6 0 1 1-12 0c0-4.2 3.1-7.4 6.7-13.3Z"
          />
        </Svg>
      );
    case "water":
      return <ManaIcon {...props} />;
    case "wood":
      return (
        <Svg {...props}>
          <path d="M19.5 4.5C12 4.5 6.5 8 5.5 16.5c8.5-1 14-4.5 14-12Z" />
          <path d="M4.5 19.5c3-3 6-6 9.5-8.5" />
        </Svg>
      );
    case "earth":
      return (
        <Svg {...props}>
          <path d="m4 17 5-9 3.5 5 2.5-3.5L20 17H4Z" />
        </Svg>
      );
    case "light":
      return (
        <Svg {...props}>
          <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
          <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" />
        </Svg>
      );
    case "dark":
      return (
        <Svg {...props}>
          <path
            fill="currentColor"
            stroke="none"
            d="M15.8 3.2A9 9 0 1 0 20.8 15 7.2 7.2 0 0 1 15.8 3.2Z"
          />
        </Svg>
      );
    default:
      return (
        <Svg {...props}>
          <circle cx="12" cy="12" r="5" />
        </Svg>
      );
  }
}

export function CardTypeIcon({ type, ...props }: IconProps & { type: CardType }) {
  switch (type) {
    case "weapon":
      return <SwordsIcon {...props} />;
    case "armor":
      return <ShieldIcon {...props} />;
    case "miracle":
      return <SparklesIcon {...props} />;
    case "sundry":
      return <FlaskIcon {...props} />;
    case "trade":
      return <ScalesIcon {...props} />;
  }
}

export function StatusIcon({
  status,
  ...props
}: IconProps & { status: DiseaseStage | TacticalStatus }) {
  switch (status) {
    case "cold":
    case "fever":
    case "hell":
      return <SkullIcon {...props} />;
    case "heaven":
      return <SparklesIcon {...props} />;
    case "flash":
      return <ElementIcon element="light" {...props} />;
    case "fog":
      return (
        <Svg {...props}>
          <path d="M4 10h16M6 14h14M3 18h12" />
        </Svg>
      );
    case "dream":
      return <ElementIcon element="dark" {...props} />;
    case "silence":
      return (
        <Svg {...props}>
          <circle cx="12" cy="12" r="8" />
          <path d="M7.5 16.5 16.5 7.5" />
        </Svg>
      );
  }
}
