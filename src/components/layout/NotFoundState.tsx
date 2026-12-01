import type { ReactNode } from "react";

interface Props {
  title: string;
  description: ReactNode;
  /** The way back, a link to somewhere the account can open */
  action: ReactNode;
}

/** Shared styling for a not-found state's way-back link */
export const notFoundActionClassName =
  "rounded-lg border px-4 py-2 text-sm transition-colors hover:bg-muted";

/**
 * In-page not-found state for a workspace or resource that does not exist or
 * is not shared with the signed-in account, with a way back
 */
const NotFoundState = ({ title, description, action }: Props) => (
  <div className="container mx-auto flex flex-col items-start gap-4 py-8">
    <div>
      <h1 className="font-bold text-2xl">{title}</h1>
      <p className="mt-2 text-muted-foreground">{description}</p>
    </div>
    {action}
  </div>
);

export default NotFoundState;
