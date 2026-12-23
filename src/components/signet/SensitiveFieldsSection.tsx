import { Button } from "@omnidotdev/thornberry/button";
import { ConfirmDialog } from "@omnidotdev/thornberry/confirm-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { sensitiveFormatLabel } from "@/lib/signet/sensitiveFormat";

import type { SensitiveFormat } from "@/lib/signet/sensitiveFormat";

export type SensitiveFieldSummary = {
  id: string;
  format: SensitiveFormat | null;
  signer: string | null;
  /** mask plus last 4 once filled, null until then */
  masked: string | null;
};

/** How long a revealed value stays on screen before it is hidden again */
const REVEAL_MS = 30_000;

type Props = {
  documentId: string;
  fields: SensitiveFieldSummary[];
  /** how long a revealed value stays on screen; tests shorten it */
  revealMs?: number;
};

/**
 * The document's sensitive fields, masked, with a reveal for each filled one.
 * A reveal is confirmed first (the API records each one in the document's
 * history), shows the value for 30 seconds, and keeps it only in this
 * component's state: never in the query cache, storage, or a URL.
 */
const SensitiveFieldsSection = ({
  documentId,
  fields,
  revealMs = REVEAL_MS,
}: Props) => {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState<SensitiveFieldSummary | null>(
    null,
  );
  const [revealed, setRevealed] = useState<{
    fieldId: string;
    value: string;
  } | null>(null);

  // hide a revealed value again after a short while
  useEffect(() => {
    if (!revealed) return;
    const timer = setTimeout(() => setRevealed(null), revealMs);
    return () => clearTimeout(timer);
  }, [revealed, revealMs]);

  const reveal = useMutation({
    // the value goes straight into component state and the mutation resolves
    // with nothing, so it never lands in the mutation cache
    mutationFn: async (fieldId: string): Promise<void> => {
      const res = await fetch(
        `/api/signet/documents/${documentId}/fields/${fieldId}/reveal`,
        { method: "POST", cache: "no-store" },
      );
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(body.error ?? "reveal_failed");
      }
      const body = (await res.json()) as { value?: string };
      if (typeof body.value !== "string") throw new Error("reveal_failed");
      setRevealed({ fieldId, value: body.value });
    },
    gcTime: 0,
    onSuccess: () => {
      setConfirming(null);
      // the reveal is now in the document's history
      queryClient.invalidateQueries({
        queryKey: ["signet", "document", documentId],
      });
    },
    onError: (e) => {
      setConfirming(null);
      toast.error(
        e.message === "interactive_session_required"
          ? "Sign in again on this device to reveal this value."
          : "Could not reveal this value.",
      );
    },
  });

  return (
    <>
      <h2 className="mt-10 flex items-center gap-2 font-medium text-lg">
        <Lock className="size-5 text-muted-foreground" /> Sensitive fields
      </h2>
      <p className="mt-1 text-muted-foreground text-sm">
        These values are encrypted and shown masked. Each reveal is recorded in
        the document's history.
      </p>
      <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {fields.map((f) => {
          const shown = revealed?.fieldId === f.id ? revealed.value : null;
          return (
            <li key={f.id} className="flex items-center gap-3 px-5 py-3.5">
              <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 font-medium text-muted-foreground text-xs">
                {sensitiveFormatLabel(f.format)}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-sm ${f.masked ? "font-mono" : "text-muted-foreground"}`}
                >
                  {shown ?? f.masked ?? "Not filled yet"}
                </p>
                {f.signer && (
                  <p className="truncate text-muted-foreground text-xs">
                    {f.signer}
                  </p>
                )}
              </div>
              {shown ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="shrink-0 gap-1.5"
                  onClick={() => setRevealed(null)}
                >
                  <EyeOff className="size-3.5" /> Hide
                </Button>
              ) : (
                f.masked && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 gap-1.5"
                    aria-label={`Reveal ${sensitiveFormatLabel(f.format)}${f.signer ? ` for ${f.signer}` : ""}`}
                    disabled={reveal.isPending}
                    onClick={() => setConfirming(f)}
                  >
                    <Eye className="size-3.5" /> Reveal
                  </Button>
                )
              )}
            </li>
          );
        })}
      </ul>
      {revealed && (
        <p className="mt-2 text-muted-foreground text-xs">
          The value hides again after 30 seconds.
        </p>
      )}

      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open) setConfirming(null);
        }}
        title="Reveal this value?"
        description="Each reveal is recorded in the document's history."
        confirmLabel="Reveal"
        confirmVariant="solid"
        pendingLabel="Revealing..."
        isPending={reveal.isPending}
        onConfirm={() => {
          if (confirming) reveal.mutate(confirming.id);
        }}
      />
    </>
  );
};

export default SensitiveFieldsSection;
