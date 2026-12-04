import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileIcon, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { uploadFile } from "@/lib/request/files";
import { BITSTREAM_EXTENSIONS } from "@/types/file";

const fileKey = (f: File) => `${f.name}:${f.size}:${f.lastModified}`;

const isBitstream = (f: File) =>
  BITSTREAM_EXTENSIONS.some((ext) => f.name.toLowerCase().endsWith(ext));

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  return `${value.toFixed(1)} ${units[i]}`;
}

export default function BitstreamUploadForm() {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);

  const uploadMutation = useMutation({
    // One request per file: POST /api/files accepts a single file part.
    mutationFn: (toUpload: File[]) =>
      Promise.allSettled(toUpload.map((f) => uploadFile(f))),
    onSuccess: (results, toUpload) => {
      const failed = toUpload.filter(
        (_, i) => results[i].status === "rejected",
      );
      const succeededCount = toUpload.length - failed.length;

      if (succeededCount > 0) {
        toast.success(
          t("bitstreamUploadForm.uploadSuccess", { count: succeededCount }),
        );
      }
      results.forEach((r, i) => {
        if (r.status === "rejected") {
          toast.error(
            t("bitstreamUploadForm.uploadFail", {
              filename: toUpload[i].name,
              reason: r.reason instanceof Error ? r.reason.message : "",
            }),
          );
        }
      });

      // Keep only the files that failed so the user can retry them.
      setFiles(failed);
    },
  });

  const isUploading = uploadMutation.isPending;

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    // Reset so selecting the same file again still fires onChange.
    e.target.value = "";

    // `accept` is only a hint to the picker, so validate the extension here too.
    const rejected = selected.filter((f) => !isBitstream(f));
    rejected.forEach((f) =>
      toast.error(
        t("bitstreamUploadForm.invalidType", {
          filename: f.name,
          extensions: BITSTREAM_EXTENSIONS.join(", "),
        }),
      ),
    );

    const accepted = selected.filter(isBitstream);
    setFiles((prev) => {
      const existing = new Set(prev.map(fileKey));
      return [...prev, ...accepted.filter((f) => !existing.has(fileKey(f)))];
    });
  };

  const removeFile = (key: string) =>
    setFiles((prev) => prev.filter((f) => fileKey(f) !== key));

  const summary =
    files.length === 0
      ? t("bitstreamUploadForm.noFileSelected")
      : files.length === 1
        ? files[0].name
        : t("bitstreamUploadForm.filesSelected", { count: files.length });

  return (
    <Card className="gap-4">
      <CardHeader className="flex items-center justify-between">
        <CardTitle className="text-2xl">
          {t("bitstreamUploadForm.title")}
        </CardTitle>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setFiles([])}
            disabled={isUploading || files.length === 0}
          >
            {t("bitstreamUploadForm.clear")}
          </Button>
          <Button
            type="button"
            onClick={() => uploadMutation.mutate(files)}
            disabled={isUploading || files.length === 0}
          >
            {isUploading
              ? t("bitstreamUploadForm.uploading")
              : t("bitstreamUploadForm.upload")}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            id="bitstream-file-input"
            type="file"
            multiple
            accept={BITSTREAM_EXTENSIONS.join(",")}
            className="hidden"
            onChange={handleSelect}
            disabled={isUploading}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => inputRef.current?.click()}
            disabled={isUploading}
          >
            {t("bitstreamUploadForm.selectFile")}
          </Button>
          <div
            className="flex flex-1 items-center rounded-md border px-3 text-sm truncate"
            aria-live="polite"
          >
            {summary}
          </div>
        </div>

        {files.length > 0 && (
          <ul className="divide-y rounded-md border">
            {files.map((f) => {
              const key = fileKey(f);
              return (
                <li
                  key={key}
                  className="flex items-center gap-3 px-3 py-2 text-sm"
                >
                  <FileIcon className="size-4 text-muted-foreground" />
                  <span className="flex-1 truncate">{f.name}</span>
                  <span className="text-muted-foreground">
                    {formatBytes(f.size)}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeFile(key)}
                    disabled={isUploading}
                    aria-label={t("bitstreamUploadForm.removeFile", {
                      filename: f.name,
                    })}
                  >
                    <X />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
